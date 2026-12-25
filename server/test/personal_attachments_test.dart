// Personal PDFs that only their owner sees (ADR-0083, #1724): the rules of
// `personal_attachments`, the protected file, immutable fields, the number
// per song and both storage limits, and the route of the person's storage.
// Their life cycle (#1720): trash and purge, with their song, after leaving
// the organization, with a closed organization and a deleted account.
// Needs sqlite3, as the servers have, to move a leaving into the past.
import 'dart:convert';
import 'dart:io';

import 'package:setding_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

const _kb = 1024;
const _mb = 1024 * 1024;

final _header = utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

/// A PDF of exactly [size] bytes (at least the header).
List<int> _pdf([int size = 0]) => [
  ..._header,
  if (size > _header.length) ...List<int>.filled(size - _header.length, 32),
];

const _collection = 'personal_attachments';

Future<Response> _upload(
  Client client,
  BandFixture f,
  String song, {
  required String user,
  String? org,
  int size = 0,
  List<int>? bytes,
  String contentType = 'application/pdf',
  String filename = 'mine.pdf',
  int? claimedSize,
}) {
  final data = bytes ?? _pdf(size);
  return client.postMultipart(
    _collection,
    {
      'id': uuid(),
      'user': user,
      'organization': org ?? f.orgId,
      'song': song,
      'name': 'My part',
      'pages': '1',
      'size_bytes': '${claimedSize ?? data.length}',
    },
    fileField: 'file',
    bytes: data,
    filename: filename,
    contentType: contentType,
  );
}

/// Downloads the file of [record] as [client] with a file token.
Future<Response> _download(Client client, Map<String, dynamic> record) async {
  final token = await client.send('POST', '/api/files/token');
  token.expectStatus(200);
  return client.send(
    'GET',
    '/api/files/$_collection/${record['id']}/${record['file']}'
        '?token=${token.json['token']}',
  );
}

void _expectFileError(Response r, String code) {
  expect(r.status, 400, reason: r.raw.body);
  expect(r.field('data.file.code'), code, reason: r.raw.body);
}

void main() {
  group('rules', () {
    late PocketBase pb;
    late BandFixture f;
    late Map<String, dynamic> song;
    late Map<String, dynamic> mine; // the member's personal PDF
    late User librarian;
    late User leader;
    late User substitute; // in the organization, in no band (ADR-0061)
    late BandFixture other; // another organization

    setUpAll(() async {
      pb = await PocketBase.start();
      f = await BandFixture.create(pb);
      other = await BandFixture.create(pb);
      song = await f.createSong(f.admin);
      leader = await f.addLeader();
      librarian = await pb.signUp('Librarian');
      await BandFixture.addOrgMember(pb, f.orgId, librarian, role: 'librarian');
      substitute = await pb.signUp('Substitute');
      await BandFixture.addOrgMember(pb, f.orgId, substitute);
      final r = await _upload(f.member, f, song['id'], user: f.member.id);
      r.expectStatus(200);
      mine = r.json;
    });
    tearDownAll(() => pb.stop());

    test('the owner creates, lists, views and downloads it', () async {
      expect(mine['user'], f.member.id);
      expect(mine['file'], endsWith('.pdf'));
      expect(mine['revision'], greaterThan(0));
      expect(mine['updated_by'], f.member.id);
      final listed = await f.member.list(_collection);
      expect(listed.map((r) => r['id']), [mine['id']]);
      (await f.member.view(_collection, mine['id'])).expectStatus(200);
      final download = await _download(f.member, mine);
      download.expectStatus(200);
      expect(download.raw.bodyBytes, _pdf());
      // Protected: no access without a token.
      final path = '/api/files/$_collection/${mine['id']}/${mine['file']}';
      expect((await f.member.send('GET', path)).status, isNot(200));
    });

    test('nobody else sees it or downloads its file, organization admins '
        'included', () async {
      for (final user in [
        f.admin,
        leader,
        librarian,
        substitute,
        f.outsider,
        other.admin,
      ]) {
        expect(await user.list(_collection), isEmpty);
        expect((await user.view(_collection, mine['id'])).status, 404);
        final download = await _download(user, mine);
        expect(download.status, isNot(200), reason: 'download as ${user.id}');
      }
      final anonymous = Client(pb);
      final r = await anonymous.send(
        'GET',
        '/api/collections/$_collection/records',
      );
      expect((r.json['items'] as List?) ?? const [], isEmpty);
    });

    test('a substitute, a librarian and an organization admin add their '
        'own', () async {
      for (final user in [substitute, librarian, f.admin]) {
        final r = await _upload(user, f, song['id'], user: user.id);
        r.expectStatus(200);
        final own = await user.list(_collection);
        expect(own.map((x) => x['id']), [r.json['id']]);
      }
    });

    test('nobody creates one for somebody else, for another organization '
        'or as an outsider', () async {
      final before = await pb.superuser.list(_collection);
      // For another person.
      expect(
        (await _upload(f.admin, f, song['id'], user: f.member.id)).status,
        400,
      );
      // A song of this organization filed under another organization.
      expect(
        (await _upload(
          other.admin,
          f,
          song['id'],
          user: other.admin.id,
          org: other.orgId,
        )).status,
        400,
      );
      // Into an organization the person is not in.
      expect(
        (await _upload(f.outsider, f, song['id'], user: f.outsider.id)).status,
        400,
      );
      expect(
        (await _upload(Client(pb), f, song['id'], user: f.member.id)).status,
        400,
      );
      expect(await pb.superuser.list(_collection), hasLength(before.length));
    });

    test('the owner renames and deletes it; others cannot change it', () async {
      final r = await _upload(f.member, f, song['id'], user: f.member.id);
      r.expectStatus(200);
      final id = r.json['id'] as String;
      for (final user in [f.admin, librarian, leader, f.outsider]) {
        expect(
          (await user.patch(_collection, id, {'name': 'Taken'})).status,
          404,
        );
      }
      (await f.member.patch(_collection, id, {
        'name': 'Renamed',
      })).expectStatus(200);
      (await f.member.patch(_collection, id, {
        'deleted': true,
      })).expectStatus(200);
      final stored = await pb.superuser.view(_collection, id);
      expect(stored.json['name'], 'Renamed');
      expect(stored.json['deleted'], isTrue);
      expect((await f.member.delete(_collection, id)).status, isNot(204));
      (await pb.superuser.view(_collection, id)).expectStatus(200);
    });

    test(
      'owner, song, organization, file, size and purged cannot change',
      () async {
        final song2 = await f.createSong(f.admin, title: 'Other');
        final r = await _upload(f.member, f, song['id'], user: f.member.id);
        r.expectStatus(200);
        final id = r.json['id'] as String;
        final before = (await pb.superuser.view(_collection, id)).json;
        for (final change in <Map<String, dynamic>>[
          {'user': f.admin.id},
          {'song': song2['id']},
          {'organization': other.orgId},
        ]) {
          expect(
            (await f.member.patch(_collection, id, change)).status,
            isNot(200),
            reason: '$change',
          );
        }
        final replaced = await f.member.patchMultipart(
          _collection,
          id,
          {},
          fileField: 'file',
          bytes: _pdf(2 * _kb),
          filename: 'other.pdf',
          contentType: 'application/pdf',
        );
        expect(replaced.status, 400);
        // Taken only on a deleted record (#1720).
        (await f.member.patch(_collection, id, {
          'purged': true,
        })).expectStatus(200);
        (await f.member.patch(_collection, id, {
          'size_bytes': 1,
        })).expectStatus(200);
        final after = (await pb.superuser.view(_collection, id)).json;
        for (final key in [
          'user',
          'song',
          'organization',
          'file',
          'size_bytes',
          'purged',
        ]) {
          expect(after[key], before[key], reason: key);
        }
      },
    );

    test('only PDFs of at most 1 MB', () async {
      final png = await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        bytes: base64.decode(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        ),
        contentType: 'image/png',
        filename: 'mine.png',
      );
      _expectFileError(png, 'validation_invalid_mime_type');
      final big = await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        size: _mb + 1,
      );
      _expectFileError(big, 'validation_file_size_limit');
    });

    test('the server sets size_bytes from the file', () async {
      final r = await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        size: 3 * _kb,
        claimedSize: 1,
      );
      r.expectStatus(200);
      expect(r.json['size_bytes'], 3 * _kb);
    });

    test('at most 5 per person and song; deleted ones make room', () async {
      final user = await pb.signUp('Collector');
      await BandFixture.addOrgMember(pb, f.orgId, user);
      final target = await f.createSong(f.admin, title: 'Five');
      final ids = <String>[];
      for (var i = 0; i < 5; i++) {
        final r = await _upload(user, f, target['id'], user: user.id);
        r.expectStatus(200);
        ids.add(r.json['id'] as String);
      }
      final sixth = await _upload(user, f, target['id'], user: user.id);
      expect(sixth.status, 400);
      expect(sixth.field('data.id.code'), 'record_limit_reached');
      // Another person and another song are not affected.
      (await _upload(
        f.member,
        f,
        target['id'],
        user: f.member.id,
      )).expectStatus(200);
      (await _upload(user, f, song['id'], user: user.id)).expectStatus(200);
      (await user.patch(_collection, ids.first, {
        'deleted': true,
      })).expectStatus(200);
      (await _upload(user, f, target['id'], user: user.id)).expectStatus(200);
    });

    test('leaving the organization hides them', () async {
      final leaver = await pb.signUp('Leaver');
      final membership = await BandFixture.addOrgMember(pb, f.orgId, leaver);
      final r = await _upload(leaver, f, song['id'], user: leaver.id);
      r.expectStatus(200);
      (await pb.superuser.patch('org_memberships', membership['id'], {
        'deleted': true,
      })).expectStatus(200);
      expect(await leaver.list(_collection), isEmpty);
      expect((await _download(leaver, r.json)).status, isNot(200));
      expect(
        (await leaver.patch(_collection, r.json['id'], {
          'name': 'Still mine',
        })).status,
        404,
      );
    });
  });

  group('storage limits', () {
    late PocketBase pb;

    setUpAll(
      () async => pb = await PocketBase.start(
        environment: {
          'SETDING_ORG_STORAGE_LIMIT_MB': '3',
          'SETDING_PERSONAL_STORAGE_LIMIT_MB': '2',
        },
      ),
    );
    tearDownAll(() => pb.stop());

    test('a person cannot go over their own limit, the trash included; '
        'others are not affected', () async {
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin);
      final a = await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        size: 900 * _kb,
      );
      a.expectStatus(200);
      (await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        size: 900 * _kb,
      )).expectStatus(200);
      // In the trash, it still counts.
      (await f.member.patch(_collection, a.json['id'], {
        'deleted': true,
      })).expectStatus(200);
      final over = await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        size: 300 * _kb,
      );
      _expectFileError(over, 'personal_storage_limit_reached');
      final own = await f.member.list(_collection);
      expect(own, hasLength(2));
      // Another person still has room.
      (await _upload(
        f.admin,
        f,
        song['id'],
        user: f.admin.id,
        size: 300 * _kb,
      )).expectStatus(200);
    });

    test('personal PDFs count toward the organization, and the '
        "organization's limit applies to them", () async {
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin);
      final before = await f.admin.send(
        'GET',
        '/api/setding/organizations/${f.orgId}/storage',
      );
      before.expectStatus(200);
      expect(before.json['used_bytes'], 0);
      (await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        size: 1000 * _kb,
      )).expectStatus(200);
      final after = await f.admin.send(
        'GET',
        '/api/setding/organizations/${f.orgId}/storage',
      );
      expect(after.json['used_bytes'], 1000 * _kb);
      // A band PDF and another person's PDF fill the organization.
      final band = await f.admin.postMultipart(
        'attachments',
        {
          'id': uuid(),
          'organization': f.orgId,
          'song': song['id'],
          'name': 'Score',
          'pages': '1',
        },
        fileField: 'file',
        bytes: _pdf(1000 * _kb),
        filename: 'score.pdf',
        contentType: 'application/pdf',
      );
      band.expectStatus(200);
      (await _upload(
        f.admin,
        f,
        song['id'],
        user: f.admin.id,
        size: 1000 * _kb,
      )).expectStatus(200);
      final full = await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        size: 200 * _kb,
      );
      _expectFileError(full, 'storage_limit_reached');
    });

    test('the personal storage route answers members with their own use, '
        'and nobody else', () async {
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin);
      (await _upload(
        f.member,
        f,
        song['id'],
        user: f.member.id,
        size: 100 * _kb,
      )).expectStatus(200);
      final path = '/api/setding/organizations/${f.orgId}/personal-storage';
      final member = await f.member.send('GET', path);
      member.expectStatus(200);
      expect(member.json['used_bytes'], 100 * _kb);
      expect(member.json['limit_bytes'], 2 * _mb);
      final admin = await f.admin.send('GET', path);
      admin.expectStatus(200);
      expect(admin.json['used_bytes'], 0);
      expect((await f.outsider.send('GET', path)).status, 404);
      expect((await Client(pb).send('GET', path)).status, 401);
    });
  });

  group('without a personal limit', () {
    late PocketBase pb;

    setUpAll(
      () async => pb = await PocketBase.start(
        environment: {
          'SETDING_ORG_STORAGE_LIMIT_MB': 'off',
          'SETDING_PERSONAL_STORAGE_LIMIT_MB': 'off',
        },
      ),
    );
    tearDownAll(() => pb.stop());

    test('the route reports no limit and uploads are not limited', () async {
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin);
      for (var i = 0; i < 5; i++) {
        (await _upload(
          f.member,
          f,
          song['id'],
          user: f.member.id,
          size: _mb,
        )).expectStatus(200);
      }
      final r = await f.member.send(
        'GET',
        '/api/setding/organizations/${f.orgId}/personal-storage',
      );
      expect(r.json['limit_bytes'], isNull);
      expect(r.json['used_bytes'], 5 * _mb);
    });
  });

  group('life cycle', () {
    late PocketBase pb;
    late BandFixture f;

    setUpAll(() async {
      pb = await PocketBase.start();
      f = await BandFixture.create(pb);
    });
    tearDownAll(() => pb.stop());

    Future<int> purge() async {
      final r = await pb.superuser.send('POST', '/api/setding/trash/purge');
      r.expectStatus(200);
      return r.json['purged'] as int;
    }

    String past(int days) => DateTime.now()
        .toUtc()
        .subtract(Duration(days: days))
        .toIso8601String()
        .replaceFirst('T', ' ');

    /// Moves the deletion of a record [days] into the past.
    Future<void> age(String collection, String id, int days) async =>
        (await pb.superuser.patch(collection, id, {
          'deleted_at': past(days),
        })).expectStatus(200);

    /// Moves the last change of an organization membership (when its
    /// person left) [days] into the past; `updated` is set by the server.
    Future<void> leftDaysAgo(String membershipId, int days) async {
      final r = await Process.run('sqlite3', [
        '${pb.dataDir}/data.db',
        "UPDATE org_memberships SET updated = '${past(days)}' "
            "WHERE id = '$membershipId';",
      ]);
      expect(r.exitCode, 0, reason: '${r.stderr}');
    }

    Future<Map<String, dynamic>> stored(String id) async {
      final r = await pb.superuser.view(_collection, id);
      r.expectStatus(200);
      return r.json;
    }

    Future<Map<String, dynamic>> upload(User user, String song) async {
      final r = await _upload(user, f, song, user: user.id);
      r.expectStatus(200);
      return r.json;
    }

    test('the owner purges a deleted one; it cannot come back', () async {
      final song = await f.createSong(f.admin);
      final mine = await upload(f.member, song['id']);
      // Not while it is not deleted.
      (await f.member.patch(_collection, mine['id'], {
        'purged': true,
      })).expectStatus(200);
      expect((await stored(mine['id']))['purged'], isFalse);
      (await f.member.patch(_collection, mine['id'], {
        'deleted': true,
        'purged': true,
      })).expectStatus(200);
      final purged = await stored(mine['id']);
      expect((purged['deleted'], purged['purged']), (true, true));
      expect(purged['file'], isEmpty);
      expect(
        (await f.member.patch(_collection, mine['id'], {
          'deleted': false,
        })).status,
        400,
      );
      // Others cannot purge it.
      final other = await upload(f.member, song['id']);
      (await f.member.patch(_collection, other['id'], {
        'deleted': true,
      })).expectStatus(200);
      for (final user in [f.admin, await f.addLeader()]) {
        expect(
          (await user.patch(_collection, other['id'], {'purged': true})).status,
          404,
        );
      }
      expect((await stored(other['id']))['purged'], isFalse);
    });

    test('deleted ones are purged after 30 days, not before', () async {
      final song = await f.createSong(f.admin);
      final old = await upload(f.member, song['id']);
      final recent = await upload(f.member, song['id']);
      for (final r in [old, recent]) {
        (await f.member.patch(_collection, r['id'], {
          'deleted': true,
        })).expectStatus(200);
      }
      await age(_collection, old['id'], 31);
      await age(_collection, recent['id'], 29);
      await purge();
      final purged = await stored(old['id']);
      expect((purged['purged'], purged['file']), (true, ''));
      expect(purged['revision'], greaterThan(old['revision']));
      expect((await stored(recent['id']))['purged'], isFalse);
    });

    test('they go with their song: kept while it is in the trash, purged '
        'with it', () async {
      final song = await f.createSong(f.admin);
      final mine = await upload(f.member, song['id']);
      final deleted = await f.admin.patch('songs', song['id'], {
        'deleted': true,
        'revision': song['revision'],
      });
      deleted.expectStatus(200);
      expect((await stored(mine['id']))['file'], isNotEmpty);
      await age('songs', song['id'], 31);
      await purge();
      final purged = await stored(mine['id']);
      expect((purged['deleted'], purged['purged']), (true, true));
      expect(purged['file'], isEmpty);
    });

    test('30 days after leaving the organization they are purged; who '
        'comes back in time keeps them', () async {
      final song = await f.createSong(f.admin);
      final gone = await pb.signUp('Gone');
      final goneMembership = await BandFixture.addOrgMember(pb, f.orgId, gone);
      final back = await pb.signUp('Back');
      final backMembership = await BandFixture.addOrgMember(pb, f.orgId, back);
      final recent = await pb.signUp('Recent');
      final recentMembership = await BandFixture.addOrgMember(
        pb,
        f.orgId,
        recent,
      );
      final ofGone = await upload(gone, song['id']);
      final ofBack = await upload(back, song['id']);
      final ofRecent = await upload(recent, song['id']);
      final ofStaying = await upload(f.member, song['id']);
      for (final m in [goneMembership, backMembership, recentMembership]) {
        (await pb.superuser.patch('org_memberships', m['id'], {
          'deleted': true,
        })).expectStatus(200);
      }
      await leftDaysAgo(goneMembership['id'], 31);
      await leftDaysAgo(backMembership['id'], 31);
      await leftDaysAgo(recentMembership['id'], 29);
      // Back joins again: an invitation brings the membership back.
      (await pb.superuser.patch('org_memberships', backMembership['id'], {
        'deleted': false,
      })).expectStatus(200);

      await purge();
      final purged = await stored(ofGone['id']);
      expect((purged['deleted'], purged['purged']), (true, true));
      expect(purged['file'], isEmpty);
      expect(purged['deleted_at'], isNotEmpty);
      for (final (who, kept) in [
        ('back', ofBack),
        ('recent', ofRecent),
        ('staying', ofStaying),
      ]) {
        final r = await stored(kept['id']);
        expect((r['purged'], r['file']), (false, kept['file']), reason: who);
      }
      // Who comes back sees them again.
      expect((await back.list(_collection)).map((r) => r['id']), [
        ofBack['id'],
      ]);
    });

    test('closing the organization takes them along', () async {
      final o = await BandFixture.create(pb);
      final song = await o.createSong(o.admin);
      final r = await _upload(o.member, o, song['id'], user: o.member.id);
      r.expectStatus(200);
      (await o.admin.delete('organizations', o.orgId)).expectStatus(204);
      (await pb.superuser.patch('organizations', o.orgId, {
        'deleted_at': past(31),
      })).expectStatus(200);
      await purge();
      expect((await pb.superuser.view(_collection, r.json['id'])).status, 404);
    });

    test('deleting the account deletes them', () async {
      final o = await BandFixture.create(pb);
      final song = await o.createSong(o.admin);
      final r = await _upload(o.member, o, song['id'], user: o.member.id);
      r.expectStatus(200);
      (await o.member.send(
        'DELETE',
        '/api/collections/users/records/${o.member.id}',
        body: {'password': 'password-123'},
      )).expectStatus(204);
      expect((await pb.superuser.view(_collection, r.json['id'])).status, 404);
    });
  });
}
