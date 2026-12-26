// Checking and repairing the stored data (pb_hooks/lib/check.js): what a
// broken disk, a half copied directory or a bug would leave behind.
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

List<int> _pdf(String text) => utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /X ($text) >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

void main() {
  test('finds and repairs what is broken, after a backup, and never touches '
      'anything else', () async {
    var pb = await PocketBase.start();
    addTearDown(() => pb.stop());
    final env = {
      'SSC_KEY_DIR': '${Directory(pb.dataDir).parent.path}/keys',
      'SSC_LANG': 'de',
    };
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin, title: 'Geheimer Titel');
    Future<File> attach(List<int> bytes, {bool sha = true}) async {
      final r = await f.admin.postMultipart(
        'attachments',
        {
          'id': uuid(),
          'organization': f.orgId,
          'song': song['id'] as String,
          'name': 'Noten',
          if (sha) 'sha256': '${sha256.convert(bytes)}',
        },
        fileField: 'file',
        bytes: bytes,
        filename: 'noten.pdf',
        contentType: 'application/pdf',
      );
      r.expectStatus(200);
      final found = await Process.run('find', [
        '${pb.dataDir}/storage',
        '-path',
        '*${r.json['id']}/${r.json['file']}',
      ]);
      return File((found.stdout as String).trim());
    }

    Future<Map<String, dynamic>> check([List<String> more = const []]) async {
      final r = await pb.command(['check', 'json', ...more], environment: env);
      expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
      final line = '${r.stdout}'
          .split('\n')
          .firstWhere((l) => l.contains('{"counts"'));
      return jsonDecode(line.substring(line.indexOf('{"counts"')))
          as Map<String, dynamic>;
    }

    List<String> kinds(Map<String, dynamic> result) =>
        (result['findings'] as List)
            .map((x) => (x as Map)['kind'] as String)
            .toList()
          ..sort();

    final whole = await attach(_pdf('heil'));
    final twin = await attach(_pdf('doppelt'));
    final broken = await attach(_pdf('doppelt'));
    final lost = await attach(_pdf('fort'));
    final silent = await attach(_pdf('ohne Prüfsumme'), sha: false);
    final set = await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Fest',
      'items': [
        {'id': uuid(), 'type': 'song', 'song': song['id']},
      ],
    });
    set.expectStatus(200);

    final fine = await check();
    expect(fine['findings'], isEmpty);
    expect((fine['counts'] as Map)['files'], 5);

    // Break things.
    broken.writeAsBytesSync(_pdf('DOPPELT'));
    silent.writeAsBytesSync(_pdf('andere Bytes!'));
    lost.deleteSync();
    final orphan = File('${pb.dataDir}/storage/pbc_1/abc/rest.pdf')
      ..createSync(recursive: true)
      ..writeAsBytesSync(_pdf('rest'));
    await Process.run('touch', ['-d', '2 hours ago', orphan.path]);
    // A running upload looks the same, but is young.
    final young = File('${pb.dataDir}/storage/pbc_1/neu/jung.pdf')
      ..createSync(recursive: true);
    Future<void> sql(String text) async {
      final r = await Process.run('sqlite3', ['${pb.dataDir}/data.db', text]);
      expect(r.exitCode, 0, reason: '${r.stderr}');
    }

    await sql(
      "UPDATE songs SET created_by = '00000000-0000-4000-8000-000000000000'",
    );
    await sql(
      "INSERT INTO event_replies (id, band, user, event, status, revision, created, updated) "
      "VALUES ('${uuid()}', '${f.id}', '${f.admin.id}', '00000000-0000-4000-8000-000000000001', 'yes', 1, '', '')",
    );

    final bad = await check();
    expect(kinds(bad), [
      'damaged',
      'damaged',
      'missing',
      'orphan',
      'reference',
      'reference',
    ]);
    // Looking changes nothing.
    expect(orphan.existsSync(), isTrue);
    expect(kinds(await check()), hasLength(6));

    // For people, without contents.
    final text = await pb.command(['check'], environment: env);
    expect('${text.stdout}', contains('Datei beschädigt'));
    expect('${text.stdout}', contains('check repair'));
    expect('${text.stdout}', isNot(contains('Geheimer Titel')));

    final repair = await pb.command(['check', 'repair'], environment: env);
    expect(repair.exitCode, 0, reason: '${repair.stdout}${repair.stderr}');
    expect(
      '${repair.stdout}',
      matches(
        RegExp(
          r'Repariert: 4, offen: 2\. Sicherung davor: before_repair_\d+\.zip',
        ),
      ),
    );
    expect(orphan.existsSync(), isFalse);
    expect(young.existsSync(), isTrue);
    expect(broken.readAsBytesSync(), _pdf('doppelt'));
    expect(twin.readAsBytesSync(), _pdf('doppelt'));
    expect(whole.readAsBytesSync(), _pdf('heil'));
    // Without a second copy only a backup brings these two back.
    expect(kinds(await check()), ['damaged', 'missing']);
    expect(
      (await pb.superuser.view(
        'songs',
        song['id'] as String,
      )).json['created_by'],
      '',
    );
    expect(await pb.superuser.list('event_replies'), isEmpty);
    expect(
      Directory(
        '${pb.dataDir}/backups',
      ).listSync().where((e) => e.path.contains('before_repair_')),
      isNotEmpty,
    );
    pb = await pb.restart();
    (await pb.superuser.view('songs', song['id'] as String)).expectStatus(200);
  });
}
