// The second copy of backups (pb_hooks/lib/backup_copies.js), its encryption,
// the trial restore, and what devices notice of a restored database
// (pb_hooks/lib/revisions.js), against a real PocketBase.
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fake_s3.dart';
import 'support/fixtures.dart';

final _pdf = utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

List<String> _names(String dir) => Directory(dir).existsSync()
    ? (Directory(dir)
          .listSync()
          .whereType<File>()
          .map((f) => f.uri.pathSegments.last)
          .toList()
        ..sort())
    : [];

Future<String> _attach(BandFixture f, String song) async {
  final r = await f.admin.postMultipart(
    'attachments',
    {'id': uuid(), 'organization': f.orgId, 'song': song, 'name': 'Score'},
    fileField: 'file',
    bytes: _pdf,
    filename: 'score.pdf',
    contentType: 'application/pdf',
  );
  r.expectStatus(200);
  return r.json['id'] as String;
}

Future<Map<String, dynamic>> _state(PocketBase pb, String key) async {
  final r = await Process.run('sqlite3', [
    '${pb.dataDir}/data.db',
    "SELECT value FROM ssc_state WHERE key = '$key'",
  ]);
  expect(r.exitCode, 0, reason: '${r.stderr}');
  return jsonDecode(r.stdout as String) as Map<String, dynamic>;
}

void main() {
  late Directory work;
  setUp(() async {
    work = await Directory.systemTemp.createTemp('songsetcentral-copies-');
    addTearDown(() => work.delete(recursive: true));
  });

  test('every backup is copied to the folder and to S3, encrypted, and comes '
      'back on another computer with the key', () async {
    final s3 = await FakeS3.start();
    addTearDown(s3.stop);
    final dir = Directory('${work.path}/nas')..createSync();
    final env = {
      'SSC_BACKUP_DIR': dir.path,
      'SSC_BACKUP_S3_ENDPOINT': s3.url,
      'SSC_BACKUP_S3_BUCKET': 'chor',
      'SSC_BACKUP_S3_KEY': FakeS3.accessKey,
      'SSC_BACKUP_S3_SECRET': 'geheimes-kennwort',
      'SSC_BACKUP_S3_PREFIX': 'zentrale',
      'SSC_BACKUP_COPY_KEEP': '2',
    };
    final pb = await PocketBase.start(environment: env);
    addTearDown(pb.stop);
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin, title: 'Streng geheimer Titel');
    await _attach(f, song['id'] as String);

    // As the nightly schedule and the admin page do it.
    (await pb.superuser.send(
      'POST',
      '/api/backups',
      body: {'name': 'auto_20260101_030000.zip'},
    )).expectStatus(204);
    // The command does the same while the server runs.
    for (final day in ['02', '03']) {
      final r = await pb.command(
        ['backup', 'auto_202601${day}_030000'],
        environment: {...env, 'SSC_KEY_DIR': '${work.path}/none'}
          ..['SSC_KEY_DIR'] = '${Directory(pb.dataDir).parent.path}/keys',
      );
      expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
    }
    final keyFile = File(
      '${Directory(pb.dataDir).parent.path}/keys/backup.key',
    );
    expect(keyFile.statSync().modeString(), 'rw-------');
    final key = keyFile.readAsStringSync().trim();
    // The two newest stay, in both places; the backups themselves all do.
    final copies = _names(dir.path);
    expect(copies, hasLength(2));
    expect(
      copies[0],
      matches(r'^ssc-[0-9a-f]{6}-auto_20260102_030000\.zip\.ssc$'),
    );
    expect(copies[1], contains('auto_20260103_030000'));
    expect(
      s3.files.keys.toList()..sort(),
      copies.map((n) => 'zentrale/$n').toList(),
    );
    expect(
      _names('${pb.dataDir}/backups').where((n) => n.endsWith('.zip')),
      hasLength(3),
    );
    expect(_names('${pb.dataDir}/backups/.work'), isEmpty);
    // Nothing of the content, and no ZIP, can be recognized.
    final raw = latin1.decode(
      File('${dir.path}/${copies[1]}').readAsBytesSync(),
    );
    expect(raw, startsWith('SSCBACKUP1 '));
    expect(raw.split('\n')[1], isNot(startsWith('UEsD')));
    final state = await _state(pb, 'backup_copy');
    expect(state['ok'], isTrue);
    expect(state['encrypted'], isTrue);
    expect('$state', isNot(contains('geheimes-kennwort')));

    // Another computer: empty server, the folder, the key.
    final other = await PocketBase.start(
      environment: {'SSC_BACKUP_DIR': dir.path},
    );
    var moved = other;
    addTearDown(() => moved.stop());
    final otherEnv = {
      'SSC_BACKUP_DIR': dir.path,
      'SSC_KEY_DIR': '${Directory(other.dataDir).parent.path}/keys',
    };
    moved = await other.restart(
      whileStopped: () async {
        final without = await other.command([
          'restore',
          'auto_20260103_030000',
        ], environment: otherEnv);
        expect(without.exitCode, isNot(0));
        expect(
          '${without.stdout}${without.stderr}',
          contains('backup-key set'),
        );
        await other.command([
          'backup-key',
          'set',
          'AAAAA-BBBBB-CCCCC-DDDDD',
        ], environment: otherEnv);
        final wrong = await other.command([
          'restore',
          'auto_20260103_030000',
        ], environment: otherEnv);
        expect(wrong.exitCode, isNot(0));
        expect('${wrong.stdout}${wrong.stderr}', contains('key is wrong'));
        final set = await other.command([
          'backup-key',
          'set',
          key.toLowerCase(),
        ], environment: otherEnv);
        expect(set.exitCode, 0, reason: '${set.stderr}');
        final r = await other.command([
          'restore',
          // The copy's own name, as `backups` and the folder show it.
          copies[1],
        ], environment: otherEnv);
        expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
        expect('${r.stdout}', contains('restored:'));
      },
    );
    final there = await moved.superuser.view('songs', song['id'] as String);
    there.expectStatus(200);
    expect(there.json['title'], 'Streng geheimer Titel');
  });

  test('a copy that fails keeps the backup, is noted without secrets and '
      'tried again', () async {
    final s3 = await FakeS3.start();
    addTearDown(s3.stop);
    s3.refuse = true;
    final env = {
      'SSC_BACKUP_DIR': '${work.path}/nicht-eingehaengt',
      'SSC_BACKUP_S3_ENDPOINT': s3.url,
      'SSC_BACKUP_S3_BUCKET': 'chor',
      'SSC_BACKUP_S3_KEY': FakeS3.accessKey,
      'SSC_BACKUP_S3_SECRET': 'geheimes-kennwort',
      'SSC_BACKUP_ENCRYPT': 'off',
    };
    final pb = await PocketBase.start(environment: env);
    addTearDown(pb.stop);
    (await pb.superuser.send(
      'POST',
      '/api/backups',
      body: {'name': 'auto_1.zip'},
    )).expectStatus(204);
    expect(_names('${pb.dataDir}/backups'), contains('auto_1.zip'));
    // A share that is not mounted is not created on the server's own disk.
    expect(Directory('${work.path}/nicht-eingehaengt').existsSync(), isFalse);
    var state = await _state(pb, 'backup_copy');
    expect(state['ok'], isFalse);
    final targets = (state['targets'] as List).cast<Map<String, dynamic>>();
    expect(targets.map((t) => t['ok']), [false, false]);
    expect('$state', isNot(contains('geheimes-kennwort')));

    s3.refuse = false;
    Directory('${work.path}/nicht-eingehaengt').createSync();
    // As if the hour had passed.
    await Process.run('sqlite3', [
      '${pb.dataDir}/data.db',
      "UPDATE ssc_state SET value = json_set(value, '\$.at', '2026-01-01T00:00:00Z') WHERE key = 'backup_copy'",
    ]);
    (await pb.superuser.send(
      'POST',
      '/api/crons/ssc_backup_copy_retry',
    )).expectStatus(204);
    for (var i = 0; i < 50; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 100));
      state = await _state(pb, 'backup_copy');
      if (state['ok'] == true) break;
    }
    expect(state['ok'], isTrue, reason: '$state');
    expect(s3.files.keys, ['ssc-plain0-auto_1.zip']);
    expect(_names('${work.path}/nicht-eingehaengt'), ['ssc-plain0-auto_1.zip']);
  });

  test(
    'wrong settings for the copies stop the start with a clear message',
    () async {
      for (final (env, message) in [
        ({'SSC_BACKUP_S3_BUCKET': 'x'}, 'SSC_BACKUP_S3_ENDPOINT is missing'),
        ({'SSC_BACKUP_ENCRYPT': 'vielleicht'}, 'SSC_BACKUP_ENCRYPT'),
        ({'SSC_BACKUP_COPY_KEEP': '0'}, 'SSC_BACKUP_COPY_KEEP'),
        ({'SSC_BACKUP_TEST_CRON': '99 4 * * 0'}, 'SSC_BACKUP_TEST_CRON "99'),
        (
          {'SSC_BACKUP_TEST_CRON': 'sonntags'},
          'SSC_BACKUP_TEST_CRON "sonntags"',
        ),
      ]) {
        await expectLater(
          PocketBase.start(environment: env),
          throwsA(
            isA<StateError>().having(
              (e) => e.message,
              'message',
              contains(message),
            ),
          ),
        );
      }
    },
  );

  test('the trial restore really restores the copy and finds a damaged '
      'one', () async {
    final dir = Directory('${work.path}/nas')..createSync();
    final env = {'SSC_BACKUP_DIR': dir.path};
    final pb = await PocketBase.start(environment: env);
    addTearDown(pb.stop);
    final full = {
      ...env,
      'SSC_KEY_DIR': '${Directory(pb.dataDir).parent.path}/keys',
    };
    final none = await pb.command(['trial-restore'], environment: full);
    expect(none.exitCode, isNot(0));
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    await _attach(f, song['id'] as String);
    expect(
      (await pb.command(['backup', 'eins'], environment: full)).exitCode,
      0,
    );
    final r = await pb.command(['trial-restore'], environment: full);
    expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
    expect('${r.stdout}', contains('3 accounts, 1 songs, 1 files'));
    expect('${r.stdout}', contains(dir.path));
    var state = await _state(pb, 'trial_restore');
    expect(state['ok'], isTrue);
    expect((state['counts'] as Map)['songs'], 1);
    // Nothing is left, and the running server has its data.
    expect(Directory('${pb.dataDir}/backups/.trial').existsSync(), isFalse);
    (await pb.superuser.view('songs', song['id'] as String)).expectStatus(200);

    final copy = Directory(dir.path).listSync().whereType<File>().single;
    final bytes = copy.readAsBytesSync();
    bytes[bytes.length ~/ 2] ^= 1;
    copy.writeAsBytesSync(bytes);
    final bad = await pb.command(['trial-restore'], environment: full);
    expect(bad.exitCode, isNot(0));
    state = await _state(pb, 'trial_restore');
    expect(state['ok'], isFalse);
    expect(state['error'], contains('damaged'));
  });

  test('after a restore every device gets every record again, also changes '
      'made before the counter caught up', () async {
    var pb = await PocketBase.start();
    addTearDown(() => pb.stop());
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin, title: 'Alt');
    final event = await f.admin.post('events', {
      'band': f.id,
      'title': 'Probe',
      'starts_at': '2027-01-01 10:00:00.000Z',
    });
    event.expectStatus(200);
    expect(
      (await pb.command(
        ['backup', 'vorher'],
        environment: {
          'SSC_KEY_DIR': '${Directory(pb.dataDir).parent.path}/keys',
        },
      )).exitCode,
      0,
    );
    for (var i = 0; i < 5; i++) {
      await f.createSong(f.admin, title: 'Neu $i');
    }
    final seen = (await pb.superuser.list('songs')).last['revision'] as int;

    // A plain restart changes nothing.
    pb = await pb.restart();
    expect((await pb.superuser.list('songs')).last['revision'], seen);

    Future<PocketBase> restore() => pb.restart(
      whileStopped: () async {
        final r = await pb.command(
          ['restore', 'vorher'],
          environment: {
            'SSC_KEY_DIR': '${Directory(pb.dataDir).parent.path}/keys',
          },
        );
        expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
      },
    );
    pb = await restore();
    final back = await pb.superuser.view('songs', song['id'] as String);
    final first = back.json['revision'] as int;
    expect(first, greaterThan(seen));
    expect(back.json['content_revision'], greaterThan(seen));
    // A device that knows the revision from now on changes the date without a
    // conflict; one that is behind is told so.
    final leader = await signIn(pb, f.admin);
    final date = await pb.superuser.view('events', event.json['id'] as String);
    (await leader.patch('events', event.json['id'] as String, {
      'title': 'Generalprobe',
      'revision': event.json['revision'],
    })).expectStatus(409);
    (await leader.patch('events', event.json['id'] as String, {
      'title': 'Generalprobe',
      'revision': date.json['revision'],
    })).expectStatus(200);

    // The same backup a second time lands above the first restore.
    await Future<void>.delayed(const Duration(seconds: 2));
    pb = await restore();
    final again = await pb.superuser.view('songs', song['id'] as String);
    expect(again.json['revision'], greaterThan(first));
  });
}
