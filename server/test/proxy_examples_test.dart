// The ready-made examples in install/beispiele: every proxy in front of the
// real image, started with its unchanged files (only the image, the ports and
// where the certificate comes from are replaced; nothing leaves this computer).
//
// Needs SSC_TEST_IMAGE and Docker; pulls caddy, nginx and traefik.
@Timeout(Duration(minutes: 5))
library;

import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/dist.dart';

const _domain = 'chor.localhost';

void main() {
  final image = Platform.environment['SSC_TEST_IMAGE'] ?? '';
  final skip = image.isEmpty ? 'needs SSC_TEST_IMAGE' : false;
  final examples = '${Directory.current.parent.path}/install/beispiele';

  for (final proxy in ['caddy', 'nginx', 'traefik']) {
    test('$proxy: https, large files, realtime and the real address', () async {
      final work = await Directory.systemTemp.createTemp(
        'songsetcentral-proxy-',
      );
      addTearDown(() => work.delete(recursive: true));
      final name =
          'songsetcentral-proxy-test-${DateTime.now().microsecondsSinceEpoch}';
      for (final f in Directory(
        '$examples/$proxy',
      ).listSync().whereType<File>()) {
        f.copySync('${work.path}/${f.uri.pathSegments.last}');
      }
      if (proxy == 'nginx') {
        Directory('${work.path}/certs').createSync();
        final r = await Process.run('openssl', [
          'req',
          '-x509',
          '-newkey',
          'rsa:2048',
          '-nodes',
          '-days',
          '2',
          '-subj',
          '/CN=$_domain', //
          '-keyout',
          '${work.path}/certs/privkey.pem',
          '-out',
          '${work.path}/certs/fullchain.pem',
        ]);
        expect(r.exitCode, 0, reason: '${r.stderr}');
      }
      if (proxy == 'traefik') {
        // No certificate from outside: Traefik uses its own then.
        final f = File('${work.path}/dynamic.yml');
        f.writeAsStringSync(
          f.readAsStringSync().replaceFirst(
            RegExp(r'      tls:\n.*letsencrypt'),
            '      tls: {}',
          ),
        );
      }
      Future<ProcessResult> compose(List<String> args) => Process.run(
        'docker',
        [
          'compose',
          '-p',
          name,
          '-f',
          '${work.path}/docker-compose.yml',
          ...args, //
        ],
        environment: {'SSC_DOMAIN': _domain},
      );
      addTearDown(() => compose(['down', '-v']));
      final file = File('${work.path}/docker-compose.yml');
      final example = file.readAsStringSync();
      final plain = await freePort();
      final port = await startOnFreePort((p) {
        file.writeAsStringSync(
          example
              .replaceFirst(RegExp(r'image: ghcr\S+'), 'image: $image')
              .replaceFirst('"80:80"', '"127.0.0.1:$plain:80"')
              .replaceFirst('"443:443"', '"127.0.0.1:$p:443"'),
        );
        return compose(['up', '-d', '--wait']);
      });

      final http = HttpClient()
        ..badCertificateCallback = ((_, _, _) => true)
        ..connectionFactory = (uri, _, _) async => uri.scheme == 'https'
            // With the name, which Caddy chooses the certificate by.
            ? ConnectionTask.fromSocket(
                Socket.connect('127.0.0.1', port).then(
                  (s) => SecureSocket.secure(
                    s,
                    host: _domain,
                    onBadCertificate: (_) => true,
                  ),
                ),
                () {},
              )
            : await Socket.startConnect('127.0.0.1', plain);
      addTearDown(() => http.close(force: true));
      Future<(int, String)> send(
        String method,
        String path, {
        Object? body,
        Map<String, String> headers = const {},
      }) async {
        final q = await http.openUrl(
          method,
          Uri.parse('https://$_domain$path'),
        );
        headers.forEach(q.headers.set);
        if (body is String) q.headers.contentType = ContentType.json;
        if (body != null) {
          q.add(body is String ? utf8.encode(body) : body as List<int>);
        }
        final r = await q.close();
        return (r.statusCode, await r.transform(utf8.decoder).join());
      }

      // The TLS certificate may take a moment.
      var config = (0, '');
      for (var i = 0; i < 40 && config.$1 != 200; i++) {
        try {
          config = await send('GET', '/api/ssc/config');
        } on IOException {
          // Not up yet.
        }
        await Future<void>.delayed(const Duration(milliseconds: 500));
      }
      expect(config.$1, 200, reason: config.$2);
      expect(config.$2, contains('songsetcentral'));

      // http leads to https.
      final q = await http.getUrl(Uri.parse('http://$_domain/account'));
      q.followRedirects = false;
      final r = await q.close();
      expect(r.statusCode, inInclusiveRange(301, 308));
      expect(r.headers.value('location'), startsWith('https://$_domain'));

      // 10 MB arrive: the server answers itself (404, no token), no proxy 413.
      // It may answer before everything is sent, and the connection then ends
      // while this side still writes; ask again until the answer is seen.
      var big = (0, '');
      for (var i = 0; i < 10 && big.$1 == 0; i++) {
        try {
          big = await send(
            'POST',
            '/api/ssc/diagnose/echo',
            body: List.filled(10 << 20, 120),
          );
        } on IOException {
          // Cut off while writing.
        }
      }
      expect(big.$1, 404);
      expect(big.$2, contains("wasn't found"));

      // Realtime says something at once, although the answer never ends.
      final line = await (await http.getUrl(
        Uri.parse('https://$_domain/api/realtime'),
      )).close();
      final first = await line
          .transform(utf8.decoder)
          .first
          .timeout(const Duration(seconds: 5));
      expect(first, contains('PB_CONNECT'));

      // The visitor's address arrives, and nobody can pretend another one.
      await compose([
        'exec',
        '-T',
        'songsetcentral',
        '/songsetcentral/pocketbase',
        'superuser',
        'upsert', //
        PocketBase.superuserEmail, PocketBase.superuserPassword,
      ]);
      final auth = await send(
        'POST',
        '/api/collections/_superusers/auth-with-password',
        body: jsonEncode({
          'identity': PocketBase.superuserEmail,
          'password': PocketBase.superuserPassword,
        }),
      );
      final token = (jsonDecode(auth.$2) as Map)['token'] as String;
      await send(
        'GET',
        '/api/ssc/config?spoof',
        headers: {
          'x-forwarded-for': '203.0.113.9',
          'x-real-ip': '203.0.113.9',
          'cf-connecting-ip': '203.0.113.9',
        },
      );
      final id = ((await compose(['ps', '-q', proxy])).stdout as String).trim();
      final own =
          ((await Process.run('docker', [
                    'inspect',
                    '-f',
                    '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{.Gateway}}{{end}}',
                    id, //
                  ])).stdout
                  as String)
              .trim()
              .split(' ');
      var ip = '';
      for (var i = 0; i < 20 && ip.isEmpty; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 500));
        final logs = await send(
          'GET',
          '/api/logs?filter=${Uri.encodeQueryComponent('data.url~"spoof"')}',
          headers: {'authorization': token},
        );
        final items = (jsonDecode(logs.$2) as Map)['items'] as List?;
        if (items != null && items.isNotEmpty) {
          ip = ((items.first as Map)['data'] as Map)['userIP'] as String;
        }
      }
      expect(
        ip,
        own[1],
        reason: 'the address of this computer, not of the proxy (${own[0]})',
      );
    }, skip: skip);
  }

  test('nas: runs with its folder for the copies', () async {
    final work = await Directory.systemTemp.createTemp('songsetcentral-nas-');
    final copies = Directory('${work.path}/kopien')..createSync();
    await Process.run('chmod', ['777', copies.path]);
    addTearDown(() => work.delete(recursive: true));
    final name =
        'songsetcentral-nas-test-${DateTime.now().microsecondsSinceEpoch}';
    final file = '${work.path}/docker-compose.yml';
    File(file).writeAsStringSync(
      File(
        '$examples/nas/docker-compose.yml',
      ).readAsStringSync().replaceFirst(RegExp(r'image: \S+'), 'image: $image'),
    );
    Future<ProcessResult> compose(List<String> args, int port) => Process.run(
      'docker',
      ['compose', '-p', name, '-f', file, ...args],
      environment: {
        'SSC_COPIES': copies.path,
        'SSC_LISTEN': '127.0.0.1',
        'SSC_PORT': '$port',
      },
    );
    addTearDown(() => compose(['down', '-v'], 1));
    final port = await startOnFreePort(
      (p) => compose(['up', '-d', '--wait'], p),
    );
    final r = await compose([
      'exec',
      '-T',
      'songsetcentral',
      '/songsetcentral/pocketbase',
      'backup',
      'probe',
    ], port);
    expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
    expect(copies.listSync().single.path, endsWith('-probe.zip.ssc'));
    final trial = await compose([
      'exec',
      '-T',
      'songsetcentral',
      '/songsetcentral/pocketbase',
      'trial-restore',
    ], port);
    expect(trial.exitCode, 0, reason: '${trial.stdout}${trial.stderr}');
    // Nothing but the two volumes can be written.
    final inspect = await Process.run('docker', [
      'inspect',
      '-f',
      '{{.HostConfig.ReadonlyRootfs}} {{.HostConfig.CapDrop}} {{.Config.User}}', //
      '$name-songsetcentral-1',
    ]);
    expect('${inspect.stdout}'.trim(), 'true [ALL] 65532:65532');
  }, skip: skip);
}
