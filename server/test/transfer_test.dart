// Moving an organization to another server (pb_hooks/lib/transfer.js).
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

final _pdf = utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

void main() {
  test('an organization arrives complete on another server and works there; '
      'nothing of others comes along', () async {
    final work = await Directory.systemTemp.createTemp('songsetcentral-move-');
    addTearDown(() => work.delete(recursive: true));
    final tar = '${work.path}/verein.tar';
    final from = await PocketBase.start();
    addTearDown(from.stop);
    final to = await PocketBase.start();
    addTearDown(to.stop);
    Map<String, String> env(PocketBase pb) => {
      'SSC_KEY_DIR': '${Directory(pb.dataDir).parent.path}/keys',
    };

    final f = await BandFixture.create(from);
    final other = await BandFixture.create(from);
    await other.createSong(other.admin, title: 'Fremder Verein');
    final song = await f.createSong(f.admin, title: 'Größtes Lied – 歌 🎵');
    final upload = await f.admin.postMultipart(
      'attachments',
      {
        'id': uuid(),
        'organization': f.orgId,
        'song': song['id'] as String,
        'name': 'Noten',
      },
      fileField: 'file',
      bytes: _pdf,
      filename: 'noten.pdf',
      contentType: 'application/pdf',
    );
    upload.expectStatus(200);
    final version = await f.admin.post('song_versions', {
      'id': uuid(),
      'band': f.id,
      'song': song['id'],
      'name': 'Kurzfassung',
      'transpose': 2,
    });
    version.expectStatus(200);
    final set = await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Fest',
      'lineup_custom': true,
      'lineup': [f.admin.id, f.member.id],
      'items': [
        {
          'id': uuid(),
          'type': 'song',
          'song': song['id'],
          'version': version.json['id'],
        },
      ],
    });
    set.expectStatus(200);
    expect(set.json['lineup'], hasLength(2));
    final event = await f.admin.post('events', {
      'id': uuid(),
      'band': f.id,
      'title': 'Konzert',
      'starts_at': '2027-05-01 18:00:00.000Z',
    });
    event.expectStatus(200);
    (await f.member.post('event_replies', {
      'id': uuid(),
      'band': f.id,
      'user': f.member.id,
      'event': event.json['id'],
      'status': 'yes',
    })).expectStatus(200);
    (await f.member.post('annotations', {
      'id': uuid(),
      'user': f.member.id,
      'song': song['id'],
      'data': {'text': 'Atmen!'},
    })).expectStatus(200);
    final post = await f.admin.post('posts', {
      'id': uuid(),
      'band': f.id,
      'title': 'Probe fällt aus',
      'body': 'Text',
    });
    post.expectStatus(200);
    final read = await f.member.post('post_reads', {
      'id': uuid(),
      'band': f.id,
      'user': f.member.id,
      'post': post.json['id'],
    });
    read.expectStatus(200);
    final media = await f.admin.post('song_media', {
      'id': uuid(),
      'organization': f.orgId,
      'band': f.id,
      'song': song['id'],
      'kind': 'link',
      'name': 'Aufnahme',
      'url': 'https://example.org/x',
    });
    media.expectStatus(200);
    final marks = await f.admin.post('group_marks', {
      'id': uuid(),
      'band': f.id,
      'song': song['id'],
      'data': {
        'a': {
          'l': 'score//P1',
          's': {'a': 1},
        },
      },
    });
    marks.expectStatus(200);

    final out = await from.command([
      'org-export',
      f.orgId,
      tar,
    ], environment: env(from));
    expect(out.exitCode, 0, reason: '${out.stdout}${out.stderr}');
    // A normal archive that other programs open.
    final listing = await Process.run('tar', ['-tf', tar]);
    expect(listing.exitCode, 0, reason: '${listing.stderr}');
    expect('${listing.stdout}', contains('rows/songs'));
    final raw = latin1.decode(File(tar).readAsBytesSync());
    for (final secret in ['Fremder Verein', other.orgId, 'tokenKey', r'$2a$']) {
      expect(raw, isNot(contains(secret)), reason: secret);
    }

    // The other server has its own people, one with the same address.
    final there = await BandFixture.create(to);
    await there.createSong(there.admin, title: 'Schon da');
    final adminMail = (await from.superuser.view(
      'users',
      f.admin.id,
    )).json['email'];
    final account = await to.superuser.post('users', {
      'email': adminMail,
      'password': 'password-456',
      'passwordConfirm': 'password-456',
      'first_name': 'Selbe',
      'last_name': 'Person',
    });
    account.expectStatus(200);

    // Unconfirmed: nothing happens without the operator's word.
    final refused = await to.command(['org-import', tar], environment: env(to));
    expect(refused.exitCode, isNot(0));
    expect('${refused.stdout}${refused.stderr}', contains('link-accounts'));
    expect((await to.superuser.list('songs')), hasLength(1));
    expect(
      Directory(
        '${to.dataDir}/storage',
      ).listSync(recursive: true).whereType<File>(),
      isEmpty,
    );

    final into = await to.command([
      'org-import',
      tar,
      'link-accounts',
    ], environment: env(to));
    expect(into.exitCode, 0, reason: '${into.stdout}${into.stderr}');
    expect('${into.stdout}', contains('1 new accounts, 1 existing ones'));

    // Everything is there, with the same ids.
    for (final (collection, id) in [
      ('songs', song['id']),
      ('attachments', upload.json['id']),
      ('song_versions', version.json['id']),
      ('setlists', set.json['id']),
      ('events', event.json['id']),
      ('posts', post.json['id']),
      ('post_reads', read.json['id']),
      ('song_media', media.json['id']),
      ('group_marks', marks.json['id']),
    ]) {
      final a = (await from.superuser.view(collection, id as String)).json;
      final b = (await to.superuser.view(collection, id)).json;
      for (final key in a.keys) {
        if ({
          'revision',
          'content_revision',
          'field_revs',
          'updated_by',
          'created_by',
          'lineup',
          'base_revision',
        }.contains(key)) {
          continue;
        }
        expect(b[key], a[key], reason: '$collection.$key');
      }
      expect(b['revision'], greaterThan(a['revision'] as int));
    }
    final checked = await to.command(['check'], environment: env(to));
    expect('${checked.stdout}', contains('Everything is fine'));

    // The admin signs in with the account that was there and may do what an
    // admin may; the member sets a password first.
    final auth = await to.guest.send(
      'POST',
      '/api/collections/users/auth-with-password',
      body: {'identity': adminMail, 'password': 'password-456'},
    );
    auth.expectStatus(200);
    final admin = User(
      to,
      account.json['id'] as String,
      auth.json['token'] as String,
    );
    final seen = await admin.view('songs', song['id'] as String);
    seen.expectStatus(200);
    (await admin.patch('songs', song['id'] as String, {
      'title': 'Neuer Titel',
      'revision': seen.json['revision'],
    })).expectStatus(200);
    expect(
      (await admin.view('setlists', set.json['id'] as String)).json['lineup'],
      contains(admin.id),
    );
    final token = await admin.send('POST', '/api/files/token');
    final file = await admin.send(
      'GET',
      '/api/files/attachments/${upload.json['id']}/${upload.json['file']}?token=${token.json['token']}',
    );
    expect(file.raw.bodyBytes, _pdf);
    expect(
      (await to.superuser.list('annotations')).single['user'],
      f.member.id,
    );
    expect((await there.admin.view('songs', song['id'] as String)).status, 404);
    // The old password of the member does not travel.
    final memberMail = (await from.superuser.view(
      'users',
      f.member.id,
    )).json['email'];
    expect(
      (await to.guest.send(
        'POST',
        '/api/collections/users/auth-with-password',
        body: {'identity': memberMail, 'password': 'password-123'},
      )).status,
      400,
    );

    // A second time, and back to where it came from: refused.
    for (final pb in [to, from]) {
      final again = await pb.command([
        'org-import',
        tar,
        'link-accounts',
      ], environment: env(pb));
      expect(again.exitCode, isNot(0));
      expect('${again.stdout}${again.stderr}', contains('already'));
    }
  });

  test('a damaged or foreign file changes nothing; private notes can stay '
      'behind', () async {
    final work = await Directory.systemTemp.createTemp('songsetcentral-move-');
    addTearDown(() => work.delete(recursive: true));
    final from = await PocketBase.start();
    addTearDown(from.stop);
    final to = await PocketBase.start();
    addTearDown(to.stop);
    final f = await BandFixture.create(from);
    final song = await f.createSong(f.admin);
    (await f.member.post('annotations', {
      'id': uuid(),
      'user': f.member.id,
      'song': song['id'],
      'data': {'text': 'Geheime Notiz'},
    })).expectStatus(200);
    (await f.admin.postMultipart(
      'attachments',
      {
        'id': uuid(),
        'organization': f.orgId,
        'song': song['id'] as String,
        'name': 'Noten',
      },
      fileField: 'file',
      bytes: _pdf,
      filename: 'noten.pdf',
      contentType: 'application/pdf',
    )).expectStatus(200);
    final tar = File('${work.path}/a.tar');
    expect(
      (await from.command([
        'org-export',
        'The Band',
        tar.path,
        'without-private',
      ])).exitCode,
      0,
    );
    final bytes = tar.readAsBytesSync();
    expect(
      utf8.decode(bytes, allowMalformed: true),
      isNot(contains('Geheime Notiz')),
    );

    final cut = File('${work.path}/cut.tar')
      ..writeAsBytesSync(bytes.sublist(0, bytes.length - 6000));
    final at = latin1.decode(bytes).indexOf('%PDF-1.4');
    final flipped = File('${work.path}/flipped.tar')
      ..writeAsBytesSync([...bytes]..[at + 12] ^= 1);
    final foreign = File('${work.path}/foreign.tar')
      ..writeAsStringSync('hallo' * 1000);
    for (final bad in [cut, flipped, foreign]) {
      final r = await to.command(['org-import', bad.path]);
      expect(r.exitCode, isNot(0), reason: bad.path);
      expect(await to.superuser.list('organizations'), isEmpty);
      expect(await to.superuser.list('users'), isEmpty);
      expect(
        Directory(
          '${to.dataDir}/storage',
        ).listSync(recursive: true).whereType<File>(),
        isEmpty,
        reason: bad.path,
      );
    }
    final good = await to.command(['org-import', tar.path]);
    expect(good.exitCode, 0, reason: '${good.stdout}${good.stderr}');
    expect(await to.superuser.list('annotations'), isEmpty);
    expect(
      (await from.command(['org-export', 'Gibt es nicht'])).exitCode,
      isNot(0),
    );
  });
}
