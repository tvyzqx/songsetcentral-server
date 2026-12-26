// Upgrading from the previous release (ADR-0063 §6, issue #1052): data
// written by the previous release's server is served by the new one after the
// documented update (the bundle directory replaced, the image tag changed).
//
// Runs only when tool/server-dist/release-test.sh (make release-gate, the
// release workflow) passes the artifacts:
//   SSC_TEST_PREVIOUS_BUNDLE  the previous release's bundle
//   SSC_TEST_BUNDLE           the new bundle (else one built now)
//   SSC_TEST_PREVIOUS_IMAGE   the previous release's image (optional)
//   SSC_TEST_IMAGE            the new image (with the previous image)
@Timeout(Duration(minutes: 5))
library;

import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/dist.dart';
import 'support/fixtures.dart';

final _env = Platform.environment;

final _pdf = utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

/// What the previous release wrote, checked on the new one.
class _Seed {
  _Seed(
    this.songId,
    this.title,
    this.filePath,
    this.email,
    this.adminId,
    this.others,
  );

  final String songId;
  final String title;
  final String filePath;
  final String email;
  final String adminId;

  /// Records of every other kind the old version knew, as it returned them.
  final List<(String, Map<String, dynamic>)> others;

  static Future<_Seed> write(PocketBase pb) async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin, title: 'Written before');
    final upload = await f.admin.postMultipart(
      'attachments',
      {
        'id': uuid(),
        'organization': f.orgId,
        'song': song['id'],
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
    final others = <(String, Map<String, dynamic>)>[];
    Future<Map<String, dynamic>?> add(
      Client client,
      String collection,
      Map<String, dynamic> body,
    ) async {
      final r = await client.post(collection, {'id': uuid(), ...body});
      if (r.status == 404) return null; // Not in this version yet.
      r.expectStatus(200);
      others.add((collection, r.json));
      return r.json;
    }

    final version = await add(f.admin, 'song_versions', {
      'band': f.id,
      'song': song['id'],
      'name': 'Kurz',
      'chordpro': '[D]Kurz',
      'transpose': 2,
    });
    await add(f.admin, 'setlists', {
      'band': f.id,
      'name': 'Fest',
      'gig_date': '2027-01-01 18:00:00.000Z',
      'items': [
        {
          'id': uuid(),
          'type': 'song',
          'song': song['id'],
          'version': version?['id'],
        },
      ],
    });
    await add(f.member, 'annotations', {
      'user': f.member.id,
      'song': song['id'],
      'data': {'text': 'Atmen'},
    });
    final event = await add(f.admin, 'events', {
      'band': f.id,
      'title': 'Konzert',
      'starts_at': '2027-01-01 18:00:00.000Z',
    });
    if (event != null) {
      await add(f.member, 'event_replies', {
        'band': f.id,
        'user': f.member.id,
        'event': event['id'],
        'status': 'yes',
      });
      await add(f.admin, 'polls', {
        'band': f.id,
        'title': 'Wann?',
        'options': [
          {'id': 'a', 'text': 'Montag'},
        ],
      });
    }
    final user = await pb.superuser.view('users', f.admin.id);
    return _Seed(
      song['id'] as String,
      'Written before',
      '/api/files/attachments/${upload.json['id']}/${upload.json['file']}',
      user.json['email'] as String,
      f.admin.id,
      others,
    );
  }

  Future<void> check(PocketBase pb, String version) async {
    final config = await pb.guest.send('GET', '/api/ssc/config');
    config.expectStatus(200);
    expect(config.json['serverVersion'], version);

    final song = await pb.superuser.view('songs', songId);
    song.expectStatus(200);
    expect(song.json['title'], title);

    // Every field of every record is what it was.
    for (final (collection, before) in others) {
      final after = await pb.superuser.view(collection, before['id'] as String);
      after.expectStatus(200);
      for (final key in before.keys) {
        expect(after.json[key], before[key], reason: '$collection.$key');
      }
    }

    final auth = await pb.guest.send(
      'POST',
      '/api/collections/users/auth-with-password',
      body: {'identity': email, 'password': 'password-123'},
    );
    auth.expectStatus(200);
    final admin = User(pb, adminId, auth.json['token'] as String);
    final token = await admin.send('POST', '/api/files/token');
    token.expectStatus(200);
    final download = await admin.send(
      'GET',
      '$filePath?token=${token.json['token']}',
    );
    download.expectStatus(200);
    expect(download.raw.bodyBytes, _pdf);

    // The new server writes to the upgraded data.
    final changed = await admin.patch('songs', songId, {
      'title': 'Written after',
      'revision': song.json['revision'],
    });
    changed.expectStatus(200);
  }
}

void main() {
  final previousBundle = _env['SSC_TEST_PREVIOUS_BUNDLE'] ?? '';

  test(
    'the new bundle takes over the data of the previous release',
    () async {
      final work = await Directory.systemTemp.createTemp(
        'songsetcentral-upgrade-',
      );
      addTearDown(() => work.delete(recursive: true));
      final next = await TestBundle.obtain(work, '9.8.7-upgradetest');

      Future<String> unpack(String archive) async {
        final r = await Process.run('tar', ['-xzf', archive, '-C', work.path]);
        expect(r.exitCode, 0, reason: '${r.stderr}');
        final listing = await Process.run('tar', ['-tzf', archive]);
        final top = (listing.stdout as String).split('\n').first.split('/')[0];
        return '${work.path}/$top';
      }

      final previous = await unpack(previousBundle);
      final current = await unpack(next.archive);
      final previousVersion = File(
        '$previous/VERSION',
      ).readAsStringSync().trim();
      expect(previousVersion, isNot(next.version));

      // The example unit's command, with /opt/songsetcentral/current a link to the
      // bundle in use and the data in its own directory.
      final unit = installFile(
        'songsetcentral.service',
      ).replaceAll(RegExp(r'\\\n\s*'), ' ');
      final exec = unit
          .split('\n')
          .firstWhere((l) => l.startsWith('ExecStart='))
          .substring('ExecStart='.length)
          .trim()
          .replaceFirst(r'$SSC_SERVE', '--http=127.0.0.1:8090')
          .split(RegExp(r'\s+'));
      final link = Link('${work.path}/current')..createSync(previous);
      String map(String a) => a
          .replaceAll('/opt/songsetcentral/current', link.path)
          .replaceAll('/var/lib/songsetcentral', '${work.path}/var');
      Future<PocketBase> start() async => PocketBase.startInstalled(
        binary: map(exec.first),
        flags: exec.skip(2).map(map).toList(),
        cleanup: await Directory.systemTemp.createTemp(
          'songsetcentral-upgrade-run-',
        ),
      );

      var pb = await start();
      final seed = await _Seed.write(pb);
      final config = await pb.guest.send('GET', '/api/ssc/config');
      expect(config.json['serverVersion'], previousVersion);
      await pb.stop();

      // The documented update: point the link to the new bundle, restart.
      link.updateSync(current);
      pb = await start();
      addTearDown(pb.stop);
      await seed.check(pb, next.version);
      // The backup from before the update can really be restored, and the
      // data has no broken references.
      for (final (command, expected) in [
        (['trial-restore'], 'trial restore ok: before_update_'),
        (['check'], 'Everything is fine'),
      ]) {
        final r = await pb.command(command);
        expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
        expect('${r.stdout}', contains(expected));
      }
    },
    skip: previousBundle.isEmpty
        ? 'needs SSC_TEST_PREVIOUS_BUNDLE (tool/server-dist/release-test.sh)'
        : false,
  );

  final previousImage = _env['SSC_TEST_PREVIOUS_IMAGE'] ?? '';
  final image = _env['SSC_TEST_IMAGE'] ?? '';

  test(
    'the new image takes over the volume of the previous release',
    () async {
      final work = await Directory.systemTemp.createTemp(
        'songsetcentral-upgrade-',
      );
      addTearDown(() => work.delete(recursive: true));
      final next = await TestBundle.obtain(work, '9.8.7-upgradetest');
      final project =
          'songsetcentral-upgrade-test-${DateTime.now().microsecondsSinceEpoch}';
      var port = 0;
      final example = installFile('docker-compose.yml');
      final composeFile = '${work.path}/docker-compose.yml';
      void write(String img) => File(composeFile).writeAsStringSync(
        example
            .replaceFirst(RegExp(r'image: \S+'), 'image: $img')
            .replaceFirst(
              RegExp(r'"\$\{SSC_LISTEN\S+:8090"'),
              '"127.0.0.1:$port:8090"',
            ),
      );
      Future<ProcessResult> compose(List<String> args) async {
        final r = await Process.run('docker', [
          'compose',
          '-p',
          project,
          '-f',
          composeFile,
          ...args,
        ]);
        expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
        return r;
      }

      addTearDown(
        () => Process.run('docker', [
          'compose',
          '-p',
          project,
          '-f',
          composeFile,
          'down',
          '-v',
        ]),
      );
      late Uri baseUrl;
      Future<void> waitUp() async {
        final deadline = DateTime.now().add(const Duration(seconds: 90));
        while (true) {
          try {
            final r = await HttpClient()
                .getUrl(baseUrl.resolve('/api/health'))
                .then((q) => q.close());
            if (r.statusCode == 200) return;
          } on SocketException {
            // not up yet
          } on HttpException {
            // not up yet
          }
          if (DateTime.now().isAfter(deadline)) {
            fail('the server did not start');
          }
          await Future<void>.delayed(const Duration(seconds: 1));
        }
      }

      // On a free port; a port taken meanwhile starts again on another
      // (#1321). The update below keeps the port: Docker releases it only
      // while it recreates the container.
      port = await startOnFreePort((p) {
        port = p;
        write(previousImage);
        return Process.run('docker', [
          'compose',
          '-p',
          project,
          '-f',
          composeFile,
          'up',
          '-d',
        ]);
      });
      baseUrl = Uri.parse('http://127.0.0.1:$port');
      await waitUp();
      await compose([
        'exec',
        '-T',
        'songsetcentral',
        '/songsetcentral/pocketbase',
        'superuser',
        'upsert',
        PocketBase.superuserEmail,
        PocketBase.superuserPassword,
        // As in the docs: the example sets the key, so the settings are
        // encrypted and every command needs the flag (#1621).
        '--encryptionEnv=SSC_SETTINGS_KEY',
      ]);
      var pb = await PocketBase.remote(baseUrl);
      final seed = await _Seed.write(pb);
      await pb.stop();

      // The documented update: change the image, recreate the container.
      write(image);
      await compose(['up', '-d']);
      await waitUp();
      pb = await PocketBase.remote(baseUrl);
      addTearDown(pb.stop);
      await seed.check(pb, next.version);
    },
    skip: previousImage.isEmpty || image.isEmpty
        ? 'needs SSC_TEST_PREVIOUS_IMAGE and SSC_TEST_IMAGE '
              '(tool/server-dist/release-test.sh)'
        : false,
  );
}
