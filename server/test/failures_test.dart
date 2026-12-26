// What happens when something breaks: the process is killed while it writes,
// the disk is full, the server restarts while devices sync.
@Timeout(Duration(minutes: 3))
library;

import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:http/http.dart' as http;
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/device.dart';
import 'support/dist.dart';
import 'support/fixtures.dart';

/// Letters at random: a backup of these files is not much smaller than they are.
String _noise(int size) {
  final random = Random(size);
  return String.fromCharCodes([
    for (var i = 0; i < size; i++) 97 + random.nextInt(26),
  ]);
}

List<int> _pdf(int size) => utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /X (${_noise(size)}) >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

void main() {
  test(
    'killed while writing: everything it confirmed is there, whole',
    () async {
      var pb = await PocketBase.start();
      addTearDown(() => pb.stop());
      final f = await BandFixture.create(pb);
      final confirmed = <String, String>{};
      final files = <String, int>{};
      var stop = false;
      Future<void> writer(int n) async {
        for (var i = 0; !stop; i++) {
          try {
            final r = await f.admin.post('songs', {
              'id': uuid(),
              'organization': f.orgId,
              'title': 'Lied $n-$i',
            });
            if (r.status != 200) continue;
            final id = r.json['id'] as String;
            confirmed[id] = 'Lied $n-$i';
            final size = 20000 + i;
            final a = await f.admin.postMultipart(
              'attachments',
              {
                'id': uuid(),
                'organization': f.orgId,
                'song': id,
                'name': 'Noten',
              },
              fileField: 'file',
              bytes: _pdf(size),
              filename: 'noten.pdf',
              contentType: 'application/pdf',
            );
            if (a.status == 200) {
              files['${a.json['id']}/${a.json['file']}'] = _pdf(size).length;
            }
          } on Exception {
            return; // The server is gone.
          }
        }
      }

      final writers = [for (var n = 0; n < 4; n++) writer(n)];
      while (confirmed.length < 40) {
        await Future<void>.delayed(const Duration(milliseconds: 5));
      }
      pb.kill();
      stop = true;
      await Future.wait(writers);
      pb = await pb.restart();
      final songs = {
        for (final s in await pb.superuser.list('songs')) s['id']: s['title'],
      };
      for (final e in confirmed.entries) {
        expect(songs[e.key], e.value);
      }
      final admin = await signIn(pb, f.admin);
      final token = (await admin.send(
        'POST',
        '/api/files/token',
      )).json['token'];
      for (final e in files.entries) {
        final r = await admin.send(
          'GET',
          '/api/files/attachments/${e.key}?token=$token',
        );
        expect(r.raw.bodyBytes.length, e.value);
      }
      // Revisions go on, without a second record under one number.
      final next = await f.createSong(admin);
      final all = await pb.superuser.list('songs');
      expect(all.map((s) => s['revision']).toSet(), hasLength(all.length));
      expect(
        next['revision'],
        greaterThanOrEqualTo(all.last['revision'] as int),
      );
      final check = await pb.command(
        ['check'],
        environment: {'SSC_LANG': 'en'},
      );
      expect('${check.stdout}', contains('Everything is fine'));
    },
  );

  test('a restart in the middle of a sync loses nothing', () async {
    var pb = await PocketBase.start();
    addTearDown(() => pb.stop());
    final f = await BandFixture.create(pb);
    for (var i = 0; i < 25; i++) {
      await f.createSong(f.admin, title: 'Lied $i');
    }
    final device = DeviceTable('songs', 'organization = "${f.orgId}"');
    await device.page(f.member);
    expect(device.records, hasLength(7));
    pb = await pb.restart();
    // Changes while the device waited.
    final admin = await signIn(pb, f.admin);
    final first = device.records.values.first;
    (await admin.patch('songs', first['id'] as String, {
      'title': 'Neu',
      'revision': first['revision'],
    })).expectStatus(200);
    await device.pull(await signIn(pb, f.member));
    final server = await pb.superuser.list('songs');
    expect(device.records, hasLength(25));
    for (final s in server) {
      expect(device.records[s['id']]!['title'], s['title']);
    }
  });

  final image = Platform.environment['SSC_TEST_IMAGE'] ?? '';
  test(
    'a full disk refuses changes, keeps the data and works again with room',
    () async {
      final name =
          'songsetcentral-full-test-${DateTime.now().microsecondsSinceEpoch}';
      Future<ProcessResult> docker(List<String> args) =>
          Process.run('docker', args);
      addTearDown(() => docker(['rm', '-f', name]));
      final port = await startOnFreePort(
        (p) => docker([
          'run',
          '-d',
          '--name',
          name,
          '--read-only',
          '-p',
          '127.0.0.1:$p:8090', //
          '--tmpfs', '/songsetcentral/pb_data:size=24m,uid=65532,gid=65532', //
          '--tmpfs', '/songsetcentral/keys:size=1m,uid=65532,gid=65532', //
          '-e',
          'SSC_REGISTRATION=open',
          '-e',
          'SSC_TRUSTED_PROXY_HEADER=none',
          image,
        ]),
      );
      final url = Uri.parse('http://127.0.0.1:$port');
      for (var i = 0; i < 100; i++) {
        try {
          final r = await http.get(url.resolve('/api/health'));
          if (r.statusCode == 200) break;
        } on Exception {
          // Not up yet.
        }
        await Future<void>.delayed(const Duration(milliseconds: 200));
      }
      const program = '/songsetcentral/pocketbase';
      await docker([
        'exec', name, program, 'superuser', 'upsert', //
        PocketBase.superuserEmail, PocketBase.superuserPassword,
      ]);
      final pb = await PocketBase.remote(url);
      addTearDown(pb.stop);
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin, title: 'Vorher');
      Future<Response> upload() => f.admin.postMultipart(
        'attachments',
        {
          'id': uuid(),
          'organization': f.orgId,
          'song': song['id'] as String,
          'name': 'Noten',
        },
        fileField: 'file',
        bytes: _pdf(1500000),
        filename: 'noten.pdf',
        contentType: 'application/pdf',
      );
      final stored = <String>[];
      Response? refused;
      for (var i = 0; i < 30 && refused == null; i++) {
        final r = await upload();
        if (r.status == 200) {
          stored.add(r.json['id'] as String);
        } else {
          refused = r;
        }
      }
      expect(refused, isNotNull);
      expect(refused!.status, inInclusiveRange(400, 599));
      expect(refused.raw.body, isNot(contains('/songsetcentral/pb_data')));

      // Reading goes on, and a refused upload left no record.
      (await f.member.view('songs', song['id'] as String)).expectStatus(200);
      expect(await f.member.list('attachments'), hasLength(stored.length));

      // A backup does not fit: it says so, and no half one stays.
      final backup = await docker(['exec', name, program, 'backup', 'voll']);
      expect(backup.exitCode, isNot(0));
      final list = await docker(['exec', name, program, 'backups']);
      expect('${list.stdout}${list.stderr}', isNot(contains('voll')));
      final diagnose = await docker(['exec', name, program, 'diagnose']);
      expect(diagnose.exitCode, 1);
      expect('${diagnose.stdout}', contains('✗ Disk space'));

      // Room again: deleting for good works on the full disk.
      for (final id in stored.take(5)) {
        (await f.admin.patch('attachments', id, {
          'deleted': true,
          'purged': true,
        })).expectStatus(200);
      }
      (await upload()).expectStatus(200);
      final check = await docker(['exec', name, program, 'check']);
      expect('${check.stdout}', contains('Everything is fine'));
      (await pb.superuser.view(
        'songs',
        song['id'] as String,
      )).expectStatus(200);
    },
    skip: image.isEmpty ? 'needs SSC_TEST_IMAGE' : false,
  );
}
