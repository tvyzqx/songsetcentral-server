// Running the server without an installer (ADR-0063, issue #1049): the
// required configuration, the automatic backups with their restore and the
// `healthcheck` console command, against a real PocketBase.
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

final _pdf = utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

Future<Map<String, dynamic>> _backupSettings(PocketBase pb) async {
  final r = await pb.superuser.send('GET', '/api/settings');
  r.expectStatus(200);
  return r.json['backups'] as Map<String, dynamic>;
}

/// Starting must fail, with [message] in the server's output.
Future<void> _expectRefused(
  Map<String, String> environment,
  String message,
) async {
  await expectLater(
    PocketBase.start(environment: environment),
    throwsA(
      isA<StateError>().having((e) => e.message, 'message', contains(message)),
    ),
  );
}

void main() {
  group('required configuration', () {
    test('the server does not start when it cannot keep its key', () async {
      await _expectRefused({
        'SSC_INVITE_KEY': '',
        'SSC_KEY_DIR': '/proc/keys-of-nobody',
      }, 'cannot save its key in /proc/keys-of-nobody');
    });

    test('console commands work without it', () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      final env = {'SSC_INVITE_KEY': ''};
      final health = await pb.command([
        'healthcheck',
        '${pb.baseUrl}',
      ], environment: env);
      expect(health.exitCode, 0, reason: '${health.stdout}${health.stderr}');
      final invite = await pb.command([
        'founder-invite',
        'Music school',
      ], environment: env);
      expect(invite.exitCode, 0, reason: '${invite.stderr}');
    });
  });

  // Issue #1621: PocketBase's settings hold the SMTP password; they are
  // encrypted with SSC_SETTINGS_KEY (`--encryptionEnv`).
  group('encrypted settings', () {
    const key = '0123456789abcdef0123456789abcdef';

    Future<String> stored(PocketBase pb) async {
      final r = await Process.run('sqlite3', [
        '${pb.dataDir}/data.db',
        "SELECT value FROM _params WHERE id = 'settings'",
      ]);
      expect(r.exitCode, 0, reason: '${r.stderr}');
      return (r.stdout as String).trim();
    }

    Future<void> setSmtpPassword(PocketBase pb) async {
      (await pb.superuser.send(
        'PATCH',
        '/api/settings',
        body: {
          'smtp': {'host': 'mail.example.org', 'password': 'smtp-secret-1621'},
        },
      )).expectStatus(200);
    }

    test('stay in plain text without the key, as before', () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      await setSmtpPassword(pb);
      expect(await stored(pb), contains('smtp-secret-1621'));
    });

    test(
      'an existing installation is encrypted at the first start with the key',
      () async {
        var pb = await PocketBase.start();
        await setSmtpPassword(pb);
        expect(await stored(pb), startsWith('{'));

        pb = await pb.restart(environment: {'SSC_SETTINGS_KEY': key});
        addTearDown(() => pb.stop());
        final value = await stored(pb);
        expect(value, isNot(startsWith('{')));
        expect(value, isNot(contains('smtp-secret-1621')));
        expect(value, isNot(contains('mail.example.org')));
        // The settings are the same.
        final settings = await pb.superuser.send('GET', '/api/settings');
        settings.expectStatus(200);
        expect(settings.field('smtp.host'), 'mail.example.org');

        // Changes stay encrypted, and the next start reads them.
        (await pb.superuser.send(
          'PATCH',
          '/api/settings',
          body: {
            'meta': {'appName': 'Encrypted'},
          },
        )).expectStatus(200);
        expect(await stored(pb), isNot(contains('Encrypted')));
        pb = await pb.restart();
        expect(
          (await pb.superuser.send(
            'GET',
            '/api/settings',
          )).field('meta.appName'),
          'Encrypted',
        );
      },
    );

    test('console commands need the key of encrypted settings', () async {
      final pb = await PocketBase.start(environment: {'SSC_SETTINGS_KEY': key});
      addTearDown(pb.stop);
      await setSmtpPassword(pb);
      final withKey = await pb.command(
        ['founder-invite', 'Music school'],
        environment: {'SSC_SETTINGS_KEY': key},
      );
      expect(withKey.exitCode, 0, reason: '${withKey.stderr}');
      final without = await pb.command(
        ['founder-invite', 'Music school'],
        environment: {'SSC_SETTINGS_KEY': ''},
      );
      expect(without.exitCode, isNot(0));
      expect(
        '${without.stdout}${without.stderr}',
        contains('missing encryption key "SSC_SETTINGS_KEY"'),
      );
    });

    test('a key of the wrong length is refused with its reason', () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      final r = await pb.command(
        ['founder-invite', 'Music school'],
        environment: {'SSC_SETTINGS_KEY': 'too-short'},
      );
      expect(r.exitCode, isNot(0));
      expect(
        '${r.stdout}${r.stderr}',
        contains('SSC_SETTINGS_KEY must have exactly 32 characters (it has 9)'),
      );
    });
  });

  group('healthcheck command', () {
    test('exits with 0 while the server answers', () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      final r = await pb.command(['healthcheck', '${pb.baseUrl}']);
      expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
      expect('${r.stdout}${r.stderr}', contains('healthy: ${pb.baseUrl}'));
    });

    test('exits with 1 when nothing answers', () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      final socket = await ServerSocket.bind(InternetAddress.loopbackIPv4, 0);
      final closed = socket.port;
      await socket.close();
      final r = await pb.command(['healthcheck', 'http://127.0.0.1:$closed']);
      expect(r.exitCode, 1);
      expect('${r.stdout}${r.stderr}', contains('unhealthy'));
    });

    test('uses SSC_HEALTH_URL without an argument', () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      final r = await pb.command(
        ['healthcheck'],
        environment: {'SSC_HEALTH_URL': '${pb.baseUrl}/'},
      );
      expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
    });
  });

  // The privacy policy on the website names the retention (#1118).
  group('request logs', () {
    Future<int> maxDays(PocketBase pb) async {
      final r = await pb.superuser.send('GET', '/api/settings');
      r.expectStatus(200);
      return (r.json['logs'] as Map<String, dynamic>)['maxDays'] as int;
    }

    test('are kept 7 days by default', () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      expect(await maxDays(pb), 7);
    });

    test('follow SSC_LOG_DAYS, also over changes in the admin UI', () async {
      var pb = await PocketBase.start(environment: {'SSC_LOG_DAYS': '2'});
      addTearDown(() => pb.stop());
      expect(await maxDays(pb), 2);

      (await pb.superuser.send(
        'PATCH',
        '/api/settings',
        body: {
          'logs': {'maxDays': 90},
        },
      )).expectStatus(200);
      pb = await pb.restart();
      expect(await maxDays(pb), 2);
    });

    test('are off with SSC_LOG_DAYS=0', () async {
      final pb = await PocketBase.start(environment: {'SSC_LOG_DAYS': '0'});
      addTearDown(pb.stop);
      expect(await maxDays(pb), 0);
    });

    test('an invalid value stops the start with a message', () async {
      await _expectRefused({
        'SSC_LOG_DAYS': 'a week',
      }, 'SSC_LOG_DAYS must be a whole number of at least 0');
      await _expectRefused({
        'SSC_LOG_DAYS': '-1',
      }, 'SSC_LOG_DAYS must be a whole number of at least 0');
    });
  });

  // Behind a proxy or tunnel every request comes from the proxy; without a
  // trusted header all clients share one rate-limit bucket (#1195).
  group('trusted proxy header', () {
    Future<List<String>> headers(PocketBase pb) async {
      final r = await pb.superuser.send('GET', '/api/settings');
      r.expectStatus(200);
      final proxy = r.json['trustedProxy'] as Map<String, dynamic>;
      return [for (final h in proxy['headers'] as List? ?? []) h as String];
    }

    /// The log entries whose message contains [text], polled because
    /// PocketBase writes its logs in batches.
    Future<List<dynamic>> logsWith(
      PocketBase pb,
      String text, {
      Duration wait = const Duration(seconds: 15),
    }) async {
      final deadline = DateTime.now().add(wait);
      while (true) {
        final r = await pb.superuser.send(
          'GET',
          '/api/logs?perPage=50&filter=${Uri.encodeQueryComponent("message~'$text'")}',
        );
        r.expectStatus(200);
        final items = r.json['items'] as List;
        if (items.isNotEmpty || DateTime.now().isAfter(deadline)) return items;
        await Future<void>.delayed(const Duration(milliseconds: 250));
      }
    }

    test('follows SSC_TRUSTED_PROXY_HEADER, also over changes in the '
        'admin UI', () async {
      var pb = await PocketBase.start(
        environment: {'SSC_TRUSTED_PROXY_HEADER': 'CF-Connecting-IP'},
      );
      addTearDown(() => pb.stop());
      expect(await headers(pb), ['CF-Connecting-IP']);

      (await pb.superuser.send(
        'PATCH',
        '/api/settings',
        body: {
          'trustedProxy': {
            'headers': ['X-Real-IP'],
          },
        },
      )).expectStatus(200);
      pb = await pb.restart();
      expect(await headers(pb), ['CF-Connecting-IP']);
    });

    test('takes a list of headers, and "none" trusts no header', () async {
      var pb = await PocketBase.start(
        environment: {
          'SSC_TRUSTED_PROXY_HEADER': ' X-Forwarded-For , X-Real-IP ',
        },
      );
      addTearDown(() => pb.stop());
      expect(await headers(pb), ['X-Forwarded-For', 'X-Real-IP']);
      pb = await pb.restart(environment: {'SSC_TRUSTED_PROXY_HEADER': 'none'});
      expect(await headers(pb), isEmpty);
      expect(
        await logsWith(
          pb,
          'No trusted proxy header',
          wait: const Duration(seconds: 5),
        ),
        isEmpty,
      );
    });

    test('without the variable, the admin UI setting stays and an empty one '
        'is reported at the start', () async {
      var pb = await PocketBase.start();
      addTearDown(() => pb.stop());
      expect(await headers(pb), isEmpty);
      final warnings = await logsWith(pb, 'No trusted proxy header');
      expect(warnings, isNotEmpty);
      expect(
        (warnings.first as Map)['message'],
        contains('SSC_TRUSTED_PROXY_HEADER'),
      );

      (await pb.superuser.send(
        'PATCH',
        '/api/settings',
        body: {
          'trustedProxy': {
            'headers': ['X-Real-IP'],
          },
        },
      )).expectStatus(200);
      pb = await pb.restart();
      expect(await headers(pb), ['X-Real-IP']);
    });

    test('gives every client its own rate limit behind the proxy', () async {
      final pb = await PocketBase.start(
        rateLimits: true,
        environment: {'SSC_TRUSTED_PROXY_HEADER': 'CF-Connecting-IP'},
      );
      addTearDown(pb.stop);
      Future<int> signIn(String ip) async => (await pb.guest.send(
        'POST',
        '/api/collections/users/auth-with-password',
        body: {
          'identity': 'nobody@songsetcentral.test',
          'password': 'wrong-password',
        },
        headers: {'CF-Connecting-IP': ip},
      )).status;

      // *:auth allows 20 sign-ins per minute and IP address. PocketBase's
      // fixed window can let a request or two more through in a loaded full
      // run (#1250), so the limit only has to be reached within a few more.
      for (var i = 0; i < 20; i++) {
        expect(await signIn('203.0.113.1'), 400);
      }
      final extra = [for (var i = 0; i < 5; i++) await signIn('203.0.113.1')];
      expect(extra, contains(429), reason: 'sign-ins 21 to 25: $extra');
      expect(extra.toSet(), everyElement(isIn([400, 429])));
      // Once refused, the same client stays refused, another one gets through.
      expect(await signIn('203.0.113.1'), 429);
      expect(await signIn('203.0.113.2'), 400);
    });

    test('an invalid value stops the start with a message', () async {
      await _expectRefused({
        'SSC_TRUSTED_PROXY_HEADER': 'CF Connecting IP',
      }, 'SSC_TRUSTED_PROXY_HEADER must name HTTP headers');
    });
  });

  group('automatic backups', () {
    test('are on by default: daily at 03:00, 14 kept', () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      final backups = await _backupSettings(pb);
      expect(backups['cron'], '0 3 * * *');
      expect(backups['cronMaxKeep'], 14);
    });

    test('follow SSC_BACKUP_CRON and SSC_BACKUP_KEEP, also over '
        'changes in the admin UI', () async {
      var pb = await PocketBase.start(
        environment: {'SSC_BACKUP_CRON': '30 2 * * 1', 'SSC_BACKUP_KEEP': '3'},
      );
      addTearDown(() => pb.stop());
      var backups = await _backupSettings(pb);
      expect(backups['cron'], '30 2 * * 1');
      expect(backups['cronMaxKeep'], 3);

      (await pb.superuser.send(
        'PATCH',
        '/api/settings',
        body: {
          'backups': {'cron': '0 0 * * *', 'cronMaxKeep': 99},
        },
      )).expectStatus(200);
      pb = await pb.restart();
      backups = await _backupSettings(pb);
      expect(backups['cron'], '30 2 * * 1');
      expect(backups['cronMaxKeep'], 3);
    });

    test('are off with SSC_BACKUP_CRON=off', () async {
      final pb = await PocketBase.start(
        environment: {'SSC_BACKUP_CRON': 'off'},
      );
      addTearDown(pb.stop);
      expect((await _backupSettings(pb))['cron'], '');
    });

    test('invalid settings stop the start with a message', () async {
      await _expectRefused({
        'SSC_BACKUP_CRON': 'every night',
      }, 'SSC_BACKUP_CRON "every night" is not a valid cron expression');
      await _expectRefused({
        'SSC_BACKUP_KEEP': '0',
      }, 'SSC_BACKUP_KEEP must be a whole number of at least 1');
      await _expectRefused({
        'SSC_BACKUP_KEEP': 'many',
      }, 'SSC_BACKUP_KEEP must be a whole number of at least 1');
    });

    test('a backup restores records, users and files', () async {
      var pb = await PocketBase.start();
      addTearDown(() => pb.stop());
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin, title: 'Before backup');
      final songId = song['id'] as String;
      final upload = await f.admin.postMultipart(
        'attachments',
        {
          'id': uuid(),
          'organization': f.orgId,
          'song': songId,
          'name': 'Score',
          'pages': '1',
          'size_bytes': '${_pdf.length}',
        },
        fileField: 'file',
        bytes: _pdf,
        filename: 'score.pdf',
        contentType: 'application/pdf',
      );
      upload.expectStatus(200);
      final filePath =
          '/api/files/attachments/${upload.json['id']}/${upload.json['file']}';

      // The backup function the cron job runs, while the server runs.
      (await pb.superuser.send(
        'POST',
        '/api/backups',
        body: {'name': 'test_backup.zip'},
      )).expectStatus(204);
      final archive = File('${pb.dataDir}/backups/test_backup.zip');
      expect(archive.existsSync(), isTrue);

      // Changes after the backup must be gone after the restore.
      (await f.admin.patch('songs', songId, {
        'title': 'After backup',
        'revision': song['revision'],
      })).expectStatus(200);
      final later = await f.createSong(f.admin, title: 'Created later');

      // Restore as the self-hosting docs describe it: stop, empty pb_data
      // except the backups, unpack the archive into it, start.
      pb = await pb.restart(
        whileStopped: () async {
          for (final entry in Directory(pb.dataDir).listSync()) {
            if (entry.uri.pathSegments.where((s) => s.isNotEmpty).last ==
                'backups') {
              continue;
            }
            entry.deleteSync(recursive: true);
          }
          final unzip = await Process.run('unzip', [
            '-q',
            archive.path,
            '-d',
            pb.dataDir,
          ]);
          expect(unzip.exitCode, 0, reason: '${unzip.stderr}');
        },
      );

      final restored = await pb.superuser.view('songs', songId);
      restored.expectStatus(200);
      expect(restored.json['title'], 'Before backup');
      expect(
        (await pb.superuser.view('songs', later['id'] as String)).status,
        404,
      );

      final user = await pb.superuser.view('users', f.admin.id);
      user.expectStatus(200);
      final auth = await pb.guest.send(
        'POST',
        '/api/collections/users/auth-with-password',
        body: {'identity': user.json['email'], 'password': 'password-123'},
      );
      auth.expectStatus(200);

      final admin = User(pb, f.admin.id, auth.json['token'] as String);
      final token = await admin.send('POST', '/api/files/token');
      token.expectStatus(200);
      final download = await admin.send(
        'GET',
        '$filePath?token=${token.json['token']}',
      );
      download.expectStatus(200);
      expect(download.raw.bodyBytes, _pdf);
    });
  });

  test('the name from before 0.1.17 is replaced, a chosen one stays', () async {
    var pb = await PocketBase.start();
    addTearDown(() => pb.stop());
    Future<List<Object?>> after(String name, String sender) async {
      final saved = await pb.superuser.send(
        'PATCH',
        '/api/settings',
        body: {
          'meta': {'appName': name, 'senderName': sender},
        },
      );
      expect(saved.status, 200);
      pb = await pb.restart();
      final now = await pb.superuser.send('GET', '/api/settings');
      return [now.field('meta.appName'), now.field('meta.senderName')];
    }

    expect(await after('SongSetCentral', 'SongSetCentral'), [
      'Songvelope',
      'Songvelope',
    ]);
    expect(await after('SongSetCentral', 'Chor'), ['Songvelope', 'Chor']);
    expect(await after('Chor Nord', 'Support'), ['Chor Nord', 'Support']);
  });

  group('public address', () {
    test(
      'SSC_URL is used for invitation links, also after a restart',
      () async {
        var pb = await PocketBase.start(
          environment: {'SSC_URL': 'https://chor.example.org/'},
        );
        addTearDown(() => pb.stop());
        final f = await BandFixture.create(pb);
        final invite = await f.admin.send(
          'POST',
          '/api/ssc/invites',
          body: {'organization': f.orgId},
        );
        expect(
          invite.json['url'],
          startsWith('https://chor.example.org/invite/'),
        );
        final settings = await pb.superuser.send('GET', '/api/settings');
        expect(settings.field('meta.appName'), 'Songvelope');
        pb = await pb.restart(
          environment: {'SSC_URL': 'https://neu.example.org'},
        );
        final after = await pb.superuser.send('GET', '/api/settings');
        expect(after.field('meta.appURL'), 'https://neu.example.org');
      },
    );

    test('an invalid address stops the start with a message', () async {
      for (final value in ['chor.example.org', 'https://a b', 'ftp://x.de']) {
        await expectLater(
          PocketBase.start(environment: {'SSC_URL': value}),
          throwsA(
            isA<StateError>().having(
              (e) => e.message,
              'message',
              contains('SSC_URL must be an address'),
            ),
          ),
        );
      }
    });
  });
}
