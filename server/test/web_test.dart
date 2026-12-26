import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// Hosting of the web client (ADR-0018): PocketBase serves the Flutter web
/// build from its public directory.
void main() {
  late PocketBase pb;
  late Directory public;
  const marker = '<!-- songsetcentral web client -->';

  setUpAll(() async {
    public = await Directory.systemTemp.createTemp('songsetcentral-public-');
    File('${public.path}/index.html').writeAsStringSync(
      '<!doctype html><html><head><base href="/"></head>'
      '<body>$marker</body></html>',
    );
    File('${public.path}/main.dart.js').writeAsStringSync('// app');
    File('${public.path}/big.js').writeAsStringSync('// the big one');
    File('${public.path}/big.js.gz')
        .writeAsBytesSync(gzip.encode(utf8.encode('// packed')));
    pb = await PocketBase.start(
      publicDir: public.path,
      environment: {
        'SSC_WEB_URL': 'https://web.test/',
        'SSC_PUBLIC_DIR': public.path,
      },
    );
  });
  tearDownAll(() async {
    await pb.stop();
    await public.delete(recursive: true);
  });

  Future<String> token(BandFixture f) async {
    final r = await f.admin.send(
      'POST',
      '/api/ssc/invites',
      body: {'organization': f.orgId},
    );
    r.expectStatus(200);
    return r.json['token'] as String;
  }

  void expectIsolated(Response r) {
    expect(r.raw.headers['cross-origin-opener-policy'], 'same-origin');
    expect(r.raw.headers['cross-origin-embedder-policy'], 'credentialless');
    // Revalidated on every load, so a deploy is visible at once (#121).
    expect(r.raw.headers['cache-control'], 'private, no-cache');
  }

  // #1196: security headers of the web client.
  void expectSecure(Response r) {
    final csp = r.raw.headers['content-security-policy'];
    expect(csp, isNotNull);
    final directives = {
      for (final d in csp!.split(';').map((d) => d.trim().split(' ')))
        d.first: d.skip(1).toList(),
    };
    expect(directives['frame-ancestors'], ["'none'"]);
    expect(directives['object-src'], ["'none'"]);
    // Scripts only from this server; WebAssembly (CanvasKit, sqlite3, …)
    // may be compiled, but no eval and no inline scripts.
    expect(directives['script-src'], ["'self'", "'wasm-unsafe-eval'"]);
    // The API and its realtime SSE are on the same origin (ADR-0018).
    expect(directives['connect-src'], contains("'self'"));
    expect(directives['worker-src'], containsAll(["'self'", 'blob:']));
    expect(r.raw.headers['x-content-type-options'], 'nosniff');
    // Invitation tokens are in URL paths.
    expect(r.raw.headers['referrer-policy'], 'no-referrer');
  }

  void expectNoSecurityHeaders(Response r) {
    expect(r.raw.headers['content-security-policy'], isNull);
    expect(r.raw.headers['referrer-policy'], isNull);
    expect(r.raw.headers['cross-origin-embedder-policy'], isNull);
    expect(r.raw.headers['cache-control'], isNot(contains('no-cache')));
  }

  test('serves the web build with security headers (#1196)', () async {
    // An empty server shows its setup page first (setup_test.dart).
    await pb.signUp();
    for (final path in ['/', '/main.dart.js', '/sets/abc']) {
      final r = await pb.guest.send('GET', path, headers: {'host': 'web.test'});
      r.expectStatus(200);
      expectSecure(r);
    }
    // The API is unchanged.
    expectNoSecurityHeaders(await pb.guest.send('GET', '/api/health'));
    expectNoSecurityHeaders(await pb.guest.send('GET', '/api/ssc/config'));
  });

  test('the landing page has a strict policy (#1196)', () async {
    final f = await BandFixture.create(pb);
    final t = await token(f);
    for (final path in ['/invite/$t', '/invite/not-a-token']) {
      final r = await pb.guest.send('GET', path);
      r.expectStatus(200);
      final csp = r.raw.headers['content-security-policy']!;
      expect(csp, contains("default-src 'none'"), reason: path);
      expect(csp, contains("frame-ancestors 'none'"), reason: path);
      expect(csp, isNot(contains('script-src')), reason: path);
      expect(r.raw.headers['x-content-type-options'], 'nosniff');
      expect(r.raw.headers['referrer-policy'], 'no-referrer');
    }
  });

  test('serves the web build with cross-origin isolation', () async {
    final page = await pb.guest.send('GET', '/');
    page.expectStatus(200);
    expect(page.raw.body, contains(marker));
    expectIsolated(page);

    final script = await pb.guest.send('GET', '/main.dart.js');
    script.expectStatus(200);
    expectIsolated(script);

    // Unchanged files are revalidated cheaply.
    final modified = script.raw.headers['last-modified'];
    expect(modified, isNotNull);
    final again = await pb.guest.send(
      'GET',
      '/main.dart.js',
      headers: {'if-modified-since': modified!},
    );
    again.expectStatus(304);

    // The API is unchanged.
    final health = await pb.guest.send('GET', '/api/health');
    health.expectStatus(200);
    expect(health.raw.headers['cross-origin-embedder-policy'], isNull);
    expect(health.raw.headers['cache-control'], isNot(contains('no-cache')));
  });

  test('large files come compressed to those who take it', () async {
    Future<Response> get(String encoding, [Map<String, String> more = const {}]) =>
        pb.guest.send('GET', '/big.js',
            headers: {'accept-encoding': encoding, ...more});
    final packed = await get('gzip, br');
    packed.expectStatus(200);
    expect(packed.raw.body, '// packed', reason: 'unpacked by the client');
    expect(packed.raw.headers['content-type'], startsWith('text/javascript'));
    expect(packed.raw.headers['vary'], contains('Accept-Encoding'));
    expectSecure(packed);
    final modified = packed.raw.headers['last-modified']!;
    (await get('gzip', {'if-modified-since': modified})).expectStatus(304);
    expect((await get('identity')).raw.body, '// the big one');
    expect((await get('gzip;q=0')).raw.body, '// the big one');
    expect((await get('gzip', {'range': 'bytes=0-1'})).raw.body, '//');
    // One without a packed one, and nothing outside.
    expect(
        (await pb.guest.send('GET', '/main.dart.js',
                headers: {'accept-encoding': 'gzip'}))
            .raw
            .body,
        '// app');
    for (final path in ['/%2e%2e/etc/x.js', '/none.js']) {
      final r = await pb.guest.send('GET', path,
          headers: {'accept-encoding': 'gzip'});
      expect(r.raw.headers['content-encoding'], isNull, reason: path);
    }
  });

  test('the landing page offers the web client', () async {
    final f = await BandFixture.create(pb);
    final t = await token(f);
    final r = await pb.guest.send('GET', '/invite/$t');
    r.expectStatus(200);
    expect(r.raw.body, contains('songsetcentral://invite/$t'));
    expect(r.raw.body, contains('Open in the browser'));
    // After the "#", so the token is in no request and no log.
    expect(r.raw.body, contains('href="https://web.test/#/join/$t"'));
  });

  // ADR-0065 (#1113): screens have path URLs, so a reload or a shared link
  // on the web hostname loads the web client (PocketBase's index fallback),
  // not a 404.
  test('app paths on the web hostname serve the web client', () async {
    for (final path in ['/sets/abc', '/songs/abc/edit', '/settings/live']) {
      final r = await pb.guest.send('GET', path, headers: {'host': 'web.test'});
      r.expectStatus(200);
      expect(r.raw.body, contains(marker), reason: path);
      expectIsolated(r);
    }
  });

  // ADR-0065: links to sets and songs open the web client in a browser.
  test('links to sets and songs use the web client\'s URL', () async {
    final r = await pb.guest.send('GET', '/api/ssc/config');
    r.expectStatus(200);
    expect(r.json['linkBase'], 'https://web.test');
  });
}
