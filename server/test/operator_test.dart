// What the operator sees and does (pb_hooks/lib/operator.js), the checks of
// `diagnose` (lib/diagnose.js) through a proxy, and the pages /account and
// /operator.
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// A reverse proxy in front of the server under test, with the mistakes
/// people make.
class _Proxy {
  _Proxy(this._server);

  final HttpServer _server;
  final _client = HttpClient();
  late Uri target;

  /// Header with the visitor's address, or null.
  String? header;
  int maxBody = 1 << 30;

  String get url => 'http://127.0.0.1:${_server.port}';

  static Future<_Proxy> start() async {
    final p = _Proxy(await HttpServer.bind(InternetAddress.loopbackIPv4, 0));
    p._server.listen((q) => p._serve(q).catchError((_) {}));
    return p;
  }

  Future<void> stop() async {
    _client.close(force: true);
    await _server.close(force: true);
  }

  Future<void> _serve(HttpRequest q) async {
    if (q.contentLength > maxBody) {
      await q.drain<void>();
      q.response.statusCode = 413;
      return q.response.close();
    }
    final r = await _client.openUrl(q.method, target.resolve('${q.uri}'));
    q.headers.forEach((name, values) {
      if (name != 'host') r.headers.set(name, values);
    });
    if (header != null) r.headers.set(header!, '203.0.113.7');
    await r.addStream(q);
    final a = await r.close();
    q.response.statusCode = a.statusCode;
    a.headers.forEach((name, values) => q.response.headers.set(name, values));
    q.response.bufferOutput = false;
    await q.response.addStream(a);
    await q.response.close();
  }
}

void main() {
  test(
    'the status is for operators only and shows nothing of the groups',
    () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      final f = await BandFixture.create(pb);
      final leader = await f.addLeader();
      await f.createSong(f.admin, title: 'Geheimer Titel');
      for (final c in <Client>[
        f.admin,
        leader,
        f.member,
        f.outsider,
        pb.guest,
      ]) {
        final refused = c == pb.guest || c is! User ? 401 : 403;
        expect(
          (await c.send('GET', '/api/ssc/operator/status')).status,
          anyOf(refused, 401),
        );
        for (final a in ['backup', 'trial-restore', 'diagnose', 'test-mail']) {
          expect(
            (await c.send('POST', '/api/ssc/operator/$a')).status,
            anyOf(refused, 401),
          );
        }
      }
      expect(Directory('${pb.dataDir}/backups').existsSync(), isFalse);
      // Something that ends in the log, with a name in it.
      final made = await pb.superuser.send('POST', '/api/ssc/operator/backup');
      made.expectStatus(200);
      final r = await pb.superuser.send('GET', '/api/ssc/operator/status');
      r.expectStatus(200);
      expect((r.json['counts'] as Map)['songs'], 1);
      expect((r.json['counts'] as Map)['accounts'], 4);
      final backups = r.json['backups'] as Map;
      expect(
        ((backups['list'] as List).single as Map)['name'],
        made.json['name'],
      );
      expect(((r.json['disk'] as Map)['free'] as num), greaterThan(0));
      for (final secret in [
        'Geheimer Titel',
        'The Band',
        'Leader',
        '@songsetcentral',
      ]) {
        expect(r.raw.body, isNot(contains(secret)));
      }
      final trial = await pb.superuser.send(
        'POST',
        '/api/ssc/operator/trial-restore',
      );
      expect(trial.json['ok'], isTrue, reason: trial.raw.body);
      expect(
        (await pb.superuser.send('POST', '/api/ssc/operator/quatsch')).status,
        404,
      );
    },
  );

  test('errors lose everything a person entered', () async {
    final pb = await PocketBase.start();
    addTearDown(pb.stop);
    final r = await Process.run('sqlite3', [
      '${pb.dataDir}/auxiliary.db',
      "INSERT INTO _logs (id, level, message, data, created) VALUES "
          "('aaaaaaaaaaaaaaa', 8, 'Mail to anna@example.org failed for \"Chor Geheim\"', '{}', '2099-01-01 00:00:00.000Z'),"
          "('bbbbbbbbbbbbbbb', 8, 'x', '{\"type\":\"request\",\"status\":500,\"method\":\"GET\",\"url\":\"/invite/abcdefghijklmnopqrstuvwxyz012345?x=1\",\"error\":\"boom\"}', '2099-01-01 00:00:00.000Z'),"
          "('ccccccccccccccc', 8, 'x', '{\"type\":\"request\",\"status\":400,\"method\":\"GET\",\"url\":\"/alltag\"}', '2099-01-01 00:00:00.000Z')",
    ]);
    expect(r.exitCode, 0, reason: '${r.stderr}');
    final s = await pb.superuser.send('GET', '/api/ssc/operator/status');
    final errors = jsonEncode(s.json['errors']);
    expect(errors, contains('GET /invite/…'));
    expect(errors, contains('boom'));
    for (final secret in ['anna@', 'Geheim', 'abcdefghij', 'alltag']) {
      expect(errors, isNot(contains(secret)));
    }
  });

  test(
    'diagnose finds the usual mistakes of a proxy and says what to do',
    () async {
      final proxy = await _Proxy.start();
      addTearDown(proxy.stop);
      var pb = await PocketBase.start(
        environment: {'SSC_URL': proxy.url, 'SSC_TRUSTED_PROXY_HEADER': 'none'},
      );
      addTearDown(() => pb.stop());
      proxy.target = pb.baseUrl;
      Future<Map<String, Map<String, dynamic>>> check() async {
        final r = await pb.superuser.send(
          'POST',
          '/api/ssc/operator/diagnose',
          body: {'lang': 'de'},
        );
        r.expectStatus(200);
        return {
          for (final c
              in (r.json['checks'] as List).cast<Map<String, dynamic>>())
            c['id'] as String: c,
        };
      }

      var c = await check();
      for (final id in [
        'writable',
        'room',
        'clock',
        'database',
        'proxy',
        'upload',
        'realtime',
      ]) {
        expect(c[id]!['level'], 'ok', reason: '${c[id]}');
      }
      expect(c['mail']!['fix'], contains('SSC_SMTP_HOST'));

      proxy
        ..header = 'X-Real-IP'
        ..maxBody = 1 << 20;
      c = await check();
      expect(c['proxy']!['level'], 'error');
      expect(
        c['proxy']!['fix'],
        contains('SSC_TRUSTED_PROXY_HEADER=X-Real-IP'),
      );
      expect(c['upload']!['level'], 'error');
      expect(c['upload']!['text'], contains('413'));

      // The setting that was recommended, and a wrong one.
      pb = await pb.restart(
        environment: {'SSC_TRUSTED_PROXY_HEADER': 'X-Real-IP'},
      );
      proxy.target = pb.baseUrl;
      c = await check();
      expect(c['proxy']!['level'], 'ok');
      expect(c['proxy']!['text'], contains('203.0.113.7'));
      proxy.header = null;
      expect((await check())['proxy']!['level'], 'warn');

      await proxy.stop();
      expect((await check())['https']!['level'], 'error');
      // Nobody else gets an answer from the echo.
      for (final token in ['', 'x']) {
        expect(
          (await pb.guest.send(
            'POST',
            '/api/ssc/diagnose/echo',
            headers: {'x-ssc-check': token},
          )).status,
          404,
        );
      }
    },
  );

  test('the command tells by its exit code, and password-link works without '
      'a mail server', () async {
    final pb = await PocketBase.start();
    addTearDown(pb.stop);
    final env = {
      'SSC_LANG': 'de',
      'SSC_URL': '${pb.baseUrl}',
      'SSC_KEY_DIR': '${Directory(pb.dataDir).parent.path}/keys',
    };
    (await pb.superuser.send(
      'PATCH',
      '/api/settings',
      body: {
        'meta': {'appURL': '${pb.baseUrl}'},
      },
    )).expectStatus(200);
    final good = await pb.command(['diagnose'], environment: env);
    expect(good.exitCode, 0, reason: '${good.stdout}');
    expect('${good.stdout}', contains('✓ Echtzeit'));
    final bad = await pb.command(
      ['diagnose'],
      environment: {...env, 'SSC_BACKUP_S3_BUCKET': 'x'},
    );
    expect(bad.exitCode, 1);
    expect('${bad.stdout}', contains('✗ Zweite Kopie'));

    final user = await pb.signUp('Anna');
    final email = (await pb.superuser.view('users', user.id)).json['email'];
    final link = await pb.command(['password-link', '$email']);
    expect(link.exitCode, 0, reason: '${link.stderr}');
    final url = RegExp(
      r'https?://\S+/reset-password/\S+',
    ).firstMatch('${link.stdout}')!;
    (await pb.guest.send(
      'GET',
      Uri.parse(url.group(0)!).path,
    )).expectStatus(200);
    expect((await pb.command(['password-link', 'x@y.zz'])).exitCode, isNot(0));
  });

  test(
    'the pages come with a strict policy and nothing else is served',
    () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      for (final path in [
        '/account',
        '/operator',
        '/pages/pages.css',
        '/pages/common.js',
        '/pages/account.js',
        '/pages/operator.js',
        '/pages/manage.js',
      ]) {
        final r = await pb.guest.send('GET', path);
        r.expectStatus(200);
        final csp = r.raw.headers['content-security-policy']!;
        expect(csp, contains("default-src 'none'"));
        expect(csp, isNot(contains('unsafe')));
        expect(r.raw.headers['cache-control'], 'no-store');
      }
      for (final path in [
        '/pages/account.html',
        '/pages/..%2flib%2fkeys.js',
        '/pages/x',
      ]) {
        expect((await pb.guest.send('GET', path)).status, 404);
      }
    },
  );
}
