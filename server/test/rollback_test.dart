// One command to the next version and one back, with Docker
// (install/zentrale.sh): from a released image to the new one and back to the
// released one with the data from before the update.
//
// Needs both images, like upgrade_test.dart:
//   SSC_TEST_PREVIOUS_IMAGE   a released image (ghcr.io/…:0.1.4)
//   SSC_TEST_IMAGE            the new image
@Timeout(Duration(minutes: 5))
library;

import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/dist.dart';
import 'support/fixtures.dart';

void main() {
  final previous = Platform.environment['SSC_TEST_PREVIOUS_IMAGE'] ?? '';
  final next = Platform.environment['SSC_TEST_IMAGE'] ?? '';

  test(
    'update and rollback with zentrale.sh keep the data of each version',
    () async {
      final work = await Directory.systemTemp.createTemp(
        'songsetcentral-rollback-',
      );
      addTearDown(() => work.delete(recursive: true));
      final id = DateTime.now().microsecondsSinceEpoch;
      final name = 'songsetcentral-rollback-test-$id';
      Future<ProcessResult> docker(List<String> args) => Process.run(
        'docker',
        args,
        workingDirectory: work.path,
        environment: {'COMPOSE_PROJECT_NAME': name},
      );
      Future<String> label(String image) async =>
          ((await docker([
                    'inspect',
                    '-f',
                    '{{index .Config.Labels "org.opencontainers.image.version"}}',
                    image,
                  ])).stdout
                  as String)
              .trim();
      final oldVersion = await label(previous);
      final newVersion = await label(next);
      expect(oldVersion, isNot(newVersion));
      // Both under one name, as in the registry.
      await docker(['tag', previous, '$name:$oldVersion']);
      await docker(['tag', next, '$name:$newVersion']);
      addTearDown(
        () => docker(['image', 'rm', '$name:$oldVersion', '$name:$newVersion']),
      );
      addTearDown(() => docker(['compose', 'down', '-v']));

      final compose = installFile(
        'docker-compose.yml',
      ).replaceFirst(RegExp(r'image: [^:]+:'), 'image: $name:');
      File(
        '${work.path}/zentrale.sh',
      ).writeAsStringSync(installFile('zentrale.sh'));
      File('${work.path}/docker-compose.yml').writeAsStringSync(compose);
      final port = await startOnFreePort((p) {
        File('${work.path}/.env').writeAsStringSync(
          'SSC_LISTEN=127.0.0.1\nSSC_PORT=$p\nSSC_VERSION=$oldVersion\nSSC_IMPRINT_URL=https://example.org/i\n',
        );
        return docker(['compose', 'up', '-d', '--wait']);
      });
      final url = Uri.parse('http://127.0.0.1:$port');
      Future<String> zentrale(List<String> args, {int expected = 0}) async {
        final r = await Process.run(
          'sh',
          ['zentrale.sh', ...args],
          workingDirectory: work.path,
          environment: {
            'COMPOSE_PROJECT_NAME': name,
            'SSC_LANG': 'de',
            // The images are here, not in a registry.
            'SSC_NO_PULL': '1',
          },
        );
        expect(r.exitCode, expected, reason: '${r.stdout}${r.stderr}');
        return '${r.stdout}${r.stderr}';
      }

      expect(
        await zentrale(['rollback'], expected: 1),
        contains('keine Version davor'),
      );
      await docker([
        'compose',
        'exec',
        '-T',
        'songsetcentral',
        '/songsetcentral/pocketbase',
        'superuser',
        'upsert', //
        PocketBase.superuserEmail, PocketBase.superuserPassword,
      ]);
      var pb = await PocketBase.remote(url);
      addTearDown(() => pb.stop());
      Future<String> running() async =>
          (await pb.guest.send('GET', '/api/ssc/config')).json['serverVersion']
              as String;
      expect(await running(), oldVersion);
      final f = await BandFixture.create(pb);
      final before = await f.createSong(f.admin, title: 'Vor dem Update');

      expect(
        await zentrale(['update', newVersion]),
        contains('Version $newVersion läuft'),
      );
      pb = await PocketBase.remote(url);
      expect(await running(), newVersion);
      final admin = await signIn(pb, f.admin);
      (await admin.view('songs', before['id'] as String)).expectStatus(200);
      final after = await admin.post('songs', {
        'id': uuid(),
        'organization': f.orgId,
        'title': 'Nach dem Update',
      });
      after.expectStatus(200);
      expect(await zentrale(['update', newVersion]), contains('läuft schon'));
      expect(await zentrale(['check']), contains('Alles in Ordnung'));

      expect(
        await zentrale(['rollback']),
        contains('Version $oldVersion läuft wieder'),
      );
      pb = await PocketBase.remote(url);
      expect(await running(), oldVersion);
      final back = await pb.superuser.view('songs', before['id'] as String);
      back.expectStatus(200);
      expect(
        (await pb.superuser.view('songs', after.json['id'] as String)).status,
        404,
      );
      // Devices ask for "everything after …": the old version must not go on
      // counting below what they have seen.
      expect(back.json['revision'], greaterThan(after.json['revision'] as int));
      // The other settings are untouched, and the lost change is not lost.
      final env = File('${work.path}/.env').readAsStringSync();
      expect(env, contains('SSC_IMPRINT_URL=https://example.org/i'));
      expect(env, contains('SSC_VERSION=$oldVersion'));
      final names = await pb.superuser.send('GET', '/api/backups');
      expect(names.raw.body, contains('before_rollback_'));

      // And forward again.
      await zentrale(['update', newVersion]);
      pb = await PocketBase.remote(url);
      expect(await running(), newVersion);
      (await pb.superuser.view(
        'songs',
        before['id'] as String,
      )).expectStatus(200);
    },
    skip: previous.isEmpty || next.isEmpty
        ? 'needs SSC_TEST_PREVIOUS_IMAGE and SSC_TEST_IMAGE'
        : false,
  );
}
