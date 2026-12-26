// The administration of an organization: the log (lib/audit.js), limited
// invitations (lib/invites.js), read-only keys for a group's website
// (lib/read_keys.js), storage by group and equal files stored once
// (lib/storage.js, lib/dedupe.js). As operator, admin, leader, planner,
// member, stranger and without an account.
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

List<int> _pdf(String text) => utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /X (${text * 2000}) >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

void main() {
  late PocketBase pb;
  setUpAll(() async => pb = await PocketBase.start());
  tearDownAll(() => pb.stop());

  Future<List<Map<String, dynamic>>> entries(Client c, BandFixture f) async {
    final r = await c.send(
      'GET',
      '/api/collections/audit_log/records?perPage=500&sort=created'
          '&filter=${Uri.encodeQueryComponent('organization = "${f.orgId}"')}',
    );
    r.expectStatus(200);
    // Without what the fixture itself does.
    return (r.json['items'] as List)
        .cast<Map<String, dynamic>>()
        .where((e) => !['group_created', 'member_added'].contains(e['action']))
        .toList();
  }

  group('the log', () {
    test('names who changed roles, removed people and deleted what, but not '
        'what follows from it', () async {
      final f = await BandFixture.create(pb);
      final leader = await f.addLeader();
      final membership = await f.membershipOf(f.member);
      (await leader.patch('memberships', membership['id'] as String, {
        'role': 'planner',
      })).expectStatus(200);
      // Without a change nothing is logged.
      (await leader.patch('memberships', membership['id'] as String, {
        'role': 'planner',
      })).expectStatus(200);
      final song = await f.createSong(f.admin, title: 'Abendlied');
      (await f.admin.patch('songs', song['id'] as String, {
        'deleted': true,
        'revision': song['revision'],
      })).expectStatus(200);
      for (final change in [
        {'deleted': false},
        {'deleted': true},
        {'deleted': true, 'purged': true},
      ]) {
        final now = await pb.superuser.view('songs', song['id'] as String);
        (await f.admin.patch('songs', song['id'] as String, {
          ...change,
          'revision': now.json['revision'],
        })).expectStatus(200);
      }
      final post = await leader.post('posts', {
        'id': uuid(),
        'band': f.id,
        'title': 'Probe fällt aus',
      });
      post.expectStatus(200);
      (await leader.patch('posts', post.json['id'] as String, {
        'deleted': true,
      })).expectStatus(200);
      final set = await leader.post('setlists', {
        'id': uuid(),
        'band': f.id,
        'name': 'Sommerfest',
        'items': <Object>[],
      });
      set.expectStatus(200);
      (await f.admin.delete('bands', f.id)).expectStatus(204);
      final org = await pb.superuser.list(
        'org_memberships',
        filter: 'organization = "${f.orgId}" && user = "${f.member.id}"',
      );
      (await f.admin.patch('org_memberships', org.single['id'] as String, {
        'deleted': true,
      })).expectStatus(200);

      final log = await entries(f.admin, f);
      String line(Map<String, dynamic> e) {
        final d = e['details'] as Map? ?? {};
        return [
          e['actor_name'],
          e['action'],
          e['person_name'],
          d['kind'],
          d['title'],
          d['from'],
          d['to'],
        ].where((x) => x != null && x != '').join(' ');
      }

      expect(log.map(line), [
        'Leader role_changed Member member planner',
        'Admin deleted songs Abendlied',
        'Admin restored songs Abendlied',
        'Admin deleted songs Abendlied',
        'Admin purged songs Abendlied',
        'Leader deleted posts Probe fällt aus',
        // The set, the memberships and the invitations of the group go with
        // it and are not listed one by one.
        'Admin deleted bands The Band',
        'Admin member_removed Member',
      ]);
      expect(log.first['band_name'], 'The Band');

      // Closing the organization: only the operator can still read it.
      (await f.admin.delete('organizations', f.orgId)).expectStatus(204);
      expect(
        (await entries(pb.superuser, f)).map(line),
        contains('Admin deleted organizations The Band'),
      );
    });

    test('is for the admins of this organization only, and nobody writes '
        'it', () async {
      final f = await BandFixture.create(pb);
      final other = await BandFixture.create(pb);
      final leader = await f.addLeader();
      final m = await f.membershipOf(f.member);
      (await f.admin.patch('memberships', m['id'] as String, {
        'role': 'planner',
      })).expectStatus(200);
      expect(await entries(f.admin, f), hasLength(1));
      final id = (await entries(f.admin, f)).single['id'] as String;
      for (final c in <Client>[
        leader,
        f.member,
        f.outsider,
        other.admin,
        pb.guest,
      ]) {
        expect(await entries(c, f), isEmpty);
        expect((await c.view('audit_log', id)).status, 404);
      }
      for (final c in <Client>[
        f.admin,
        leader,
        f.member,
        other.admin,
        pb.guest,
      ]) {
        expect(
          (await c.post('audit_log', {
            'organization': f.orgId,
            'action': 'x',
          })).status,
          403,
        );
        expect((await c.patch('audit_log', id, {'action': 'x'})).status, 403);
        expect((await c.delete('audit_log', id)).status, 403);
      }
      // Not even by accident in the admin pages.
      expect(
        (await pb.superuser.patch('audit_log', id, {'action': 'x'})).status,
        400,
      );
      expect((await entries(f.admin, f)).single['action'], 'role_changed');
    });

    test(
      'an operator is noted as such; a refused change is not logged',
      () async {
        final f = await BandFixture.create(pb);
        final m = await f.membershipOf(f.member);
        expect(
          (await f.member.patch('memberships', m['id'] as String, {
            'role': 'admin',
          })).status,
          404,
        );
        (await pb.superuser.patch('memberships', m['id'] as String, {
          'role': 'planner',
        })).expectStatus(200);
        final log = await entries(f.admin, f);
        expect(log.single['actor_name'], '');
        expect((log.single['details'] as Map)['operator'], isTrue);
      },
    );

    test('forgets the names of a deleted account, and everything after its '
        'time', () async {
      final f = await BandFixture.create(pb);
      final leader = await f.addLeader();
      final m = await f.membershipOf(f.member);
      (await leader.patch('memberships', m['id'] as String, {
        'role': 'planner',
      })).expectStatus(200);
      for (final u in [leader, f.member]) {
        (await u.send(
          'DELETE',
          '/api/collections/users/records/${u.id}',
          body: {'password': 'password-123'},
        )).expectStatus(204);
      }
      final log = await entries(f.admin, f);
      expect(jsonEncode(log), isNot(contains('Leader')));
      expect(jsonEncode(log), isNot(contains('Member')));
      expect(log.map((e) => e['action']), [
        'role_changed',
        'account_deleted',
        'account_deleted',
      ]);
      expect(log.first['actor'], '');

      await Process.run('sqlite3', [
        '${pb.dataDir}/data.db',
        "UPDATE audit_log SET created = '2020-01-01 00:00:00.000Z' WHERE id = '${log.first['id']}'",
      ]);
      (await pb.superuser.send(
        'POST',
        '/api/crons/ssc_audit_sweep',
      )).expectStatus(204);
      for (var i = 0; i < 40; i++) {
        if ((await entries(f.admin, f)).length == 2) break;
        await Future<void>.delayed(const Duration(milliseconds: 50));
      }
      expect(await entries(f.admin, f), hasLength(2));
    });
  });

  group('invitations', () {
    Future<Response> invite(
      Client c,
      BandFixture f,
      Map<String, Object?> more,
    ) => c.send(
      'POST',
      '/api/ssc/invites',
      body: {'organization': f.orgId, 'band': f.id, ...more},
    );
    Future<Response> redeem(Client c, String token) =>
        c.send('POST', '/api/ssc/invites/$token/redeem');

    test(
      'end after their number of uses, also when several come at once',
      () async {
        final f = await BandFixture.create(pb);
        final r = await invite(f.admin, f, {'max_uses': 2, 'days': 30});
        r.expectStatus(200);
        final token = r.json['token'] as String;
        expect(
          DateTime.parse(
            r.json['expires'] as String,
          ).difference(DateTime.now().toUtc()).inHours,
          inInclusiveRange(719, 720),
        );
        // Somebody who is in already does not use it up.
        (await redeem(f.member, token)).expectStatus(200);
        final people = [for (var i = 0; i < 4; i++) await pb.signUp()];
        final answers = await Future.wait(people.map((p) => redeem(p, token)));
        expect(answers.map((a) => a.status).toList()..sort(), [
          200,
          200,
          410,
          410,
        ]);
        final preview = await pb.guest.send('GET', '/api/ssc/invites/$token');
        expect(preview.json['status'], 'used');
        final seen = (await f.admin.list('invites')).single;
        expect(seen['uses'], 2);
        expect(seen['max_uses'], 2);
        final log = await entries(f.admin, f);
        expect(log.map((e) => e['action']), [
          'invite_created',
          'member_joined',
          'member_joined',
        ]);
      },
    );

    test('without a limit work as before', () async {
      final f = await BandFixture.create(pb);
      final r = await invite(f.admin, f, {});
      for (var i = 0; i < 3; i++) {
        (await redeem(
          await pb.signUp(),
          r.json['token'] as String,
        )).expectStatus(200);
      }
      expect(
        (await pb.guest.send(
          'GET',
          '/api/ssc/invites/${r.json['token']}',
        )).json['status'],
        'valid',
      );
    });

    test('wrong limits are refused, and nobody changes them later', () async {
      final f = await BandFixture.create(pb);
      for (final bad in [
        {'max_uses': 0},
        {'max_uses': 1001},
        {'max_uses': 1.5},
        {'max_uses': 'viele'},
        {'days': 91},
        {'days': -1},
      ]) {
        expect((await invite(f.admin, f, bad)).status, 400, reason: '$bad');
      }
      final r = await invite(f.admin, f, {'max_uses': 1});
      for (final change in [
        {'max_uses': 100},
        {'uses': 0},
      ]) {
        expect(
          (await f.admin.patch(
            'invites',
            r.json['id'] as String,
            change,
          )).status,
          404,
        );
      }
      final leader = await f.addLeader();
      (await leader.patch('invites', r.json['id'] as String, {
        'revoked': true,
      })).expectStatus(200);
      expect((await entries(f.admin, f)).last['action'], 'invite_revoked');
    });
  });

  group('read-only keys', () {
    Future<Response> create(
      Client c,
      String band, [
      Map<String, Object?>? more,
    ]) => c.send(
      'POST',
      '/api/ssc/read-keys',
      body: {
        'band': band,
        'name': 'Webseite',
        'scopes': ['events', 'setlists', 'songs'],
        ...?more,
      },
    );
    Future<Response> read(String what, String key) => pb.guest.send(
      'GET',
      '/api/ssc/read/$what',
      headers: {'x-ssc-key': key},
    );
    Future<void> turnOn(BandFixture f) async => (await f.admin.patch(
      'organizations',
      f.orgId,
      {'read_keys': true},
    )).expectStatus(200);

    test('are off until an admin turns them on; leaders make them, others '
        'do not', () async {
      final f = await BandFixture.create(pb);
      final leader = await f.addLeader();
      final planner = await f.addPlanner();
      expect((await create(leader, f.id)).status, 403);
      for (final c in <Client>[
        leader,
        planner,
        f.member,
        f.outsider,
        pb.guest,
      ]) {
        expect(
          (await c.patch('organizations', f.orgId, {'read_keys': true})).status,
          404,
        );
      }
      await turnOn(f);
      final r = await create(leader, f.id);
      r.expectStatus(200);
      expect(r.json['key'], matches(r'^ssc_[A-Za-z0-9]{40}$'));
      for (final c in <Client>[planner, f.member, f.outsider]) {
        expect((await create(c, f.id)).status, 404);
        expect(
          await c
              .list('read_keys', filter: 'id != ""')
              .catchError((_) => <Map<String, dynamic>>[]),
          isEmpty,
        );
        expect(
          (await c.send(
            'POST',
            '/api/ssc/read-keys/${r.json['id']}/revoke',
          )).status,
          404,
        );
      }
      expect((await create(pb.guest, f.id)).status, 401);
      final stored = await pb.superuser.view(
        'read_keys',
        r.json['id'] as String,
      );
      expect(jsonEncode(stored.json), isNot(contains(r.json['key'] as String)));
      final listed = await leader.view('read_keys', r.json['id'] as String);
      expect(listed.json.containsKey('key_hash'), isFalse);
      expect(
        (await leader.patch('read_keys', r.json['id'] as String, {
          'expires': '2099-01-01 00:00:00.000Z',
        })).status,
        403,
      );
      expect((await entries(f.admin, f)).map((e) => e['action']), [
        'read_keys_on',
        'read_key_created',
      ]);
    });

    test('show only what may be on a poster, of this group only', () async {
      final f = await BandFixture.create(pb);
      await turnOn(f);
      final other = await f.admin.post('bands', {
        'name': 'Andere',
        'organization': f.orgId,
      });
      other.expectStatus(200);
      Future<Map<String, dynamic>> song(String title, Object groups) async {
        final r = await f.admin.post('songs', {
          'id': uuid(),
          'organization': f.orgId,
          'title': title,
          'chordpro': '{title: $title}\n{artist: Volkslied}\nGeheimer Text',
          'share_groups': groups,
        });
        r.expectStatus(200);
        return r.json;
      }

      final mine = await song('Unser Lied', [f.id]);
      final hidden = await song('Fremdes Lied', [other.json['id']]);
      await song('Lied für alle', 'all');
      String day(int d) => DateTime.now()
          .toUtc()
          .add(Duration(days: d))
          .toIso8601String()
          .replaceFirst('T', ' ');
      for (final (title, d) in [('Alt', -10), ('Konzert', 5)]) {
        (await f.admin.post('events', {
          'id': uuid(),
          'band': f.id,
          'title': title,
          'type': 'concert',
          'starts_at': day(d),
          'location': 'Kirche',
          'notes': 'Schlüssel unter der Matte',
          'contact': 'Anna 0123',
        })).expectStatus(200);
      }
      (await f.admin.post('setlists', {
        'id': uuid(),
        'band': f.id,
        'name': 'Konzert',
        'gig_date': day(5),
        'items': [
          {'id': uuid(), 'type': 'song', 'song': mine['id']},
          {'id': uuid(), 'type': 'song', 'song': hidden['id']},
          {'id': uuid(), 'type': 'text', 'note': 'Interne Ansage'},
        ],
      })).expectStatus(200);
      final key = (await create(f.admin, f.id)).json['key'] as String;
      final events = await read('events', key);
      events.expectStatus(200);
      expect((events.json['items'] as List).map((e) => (e as Map)['title']), [
        'Konzert',
      ]);
      expect(((events.json['items'] as List).single as Map).keys.toSet(), {
        'title',
        'type',
        'starts_at',
        'ends_at',
        'location',
      });
      final sets = await read('setlists', key);
      expect(
        (sets.json['items'] as List).single,
        containsPair('songs', [
          {'title': 'Unser Lied', 'artist': 'Volkslied'},
        ]),
      );
      final songs = await read('songs', key);
      expect((songs.json['items'] as List).map((e) => (e as Map)['title']), [
        'Lied für alle',
        'Unser Lied',
      ]);
      for (final r in [events, sets, songs]) {
        for (final secret in [
          'Geheimer Text',
          'Matte',
          'Anna',
          'Interne',
          'Fremdes',
        ]) {
          expect(r.raw.body, isNot(contains(secret)));
        }
      }
      expect((await read('users', key)).status, 404);
      // The key opens nothing else.
      final guest = await pb.guest.send(
        'GET',
        '/api/collections/songs/records',
        headers: {'x-ssc-key': key},
      );
      expect(guest.json['items'], isEmpty);
    });

    test('end when they are revoked, expired, turned off or used too '
        'much', () async {
      final f = await BandFixture.create(pb);
      await turnOn(f);
      final leader = await f.addLeader();
      Future<String> fresh([Map<String, Object?>? more]) async =>
          (await create(leader, f.id, more)).json['key'] as String;

      final narrow = await fresh({
        'scopes': ['events'],
      });
      (await read('events', narrow)).expectStatus(200);
      expect((await read('songs', narrow)).status, 401);
      for (final bad in ['', 'ssc_x', 'ssc_${'a' * 40}']) {
        expect((await read('events', bad)).status, 401);
      }
      final made = await create(leader, f.id);
      final key = made.json['key'] as String;
      (await f.admin.send(
        'POST',
        '/api/ssc/read-keys/${made.json['id']}/revoke',
      )).expectStatus(204);
      expect((await read('events', key)).status, 401);

      final expired = await create(leader, f.id, {'days': 1});
      await Process.run('sqlite3', [
        '${pb.dataDir}/data.db',
        "UPDATE read_keys SET expires = '2020-01-01 00:00:00.000Z' WHERE id = '${expired.json['id']}'",
      ]);
      expect((await read('events', expired.json['key'] as String)).status, 401);

      (await f.admin.patch('organizations', f.orgId, {
        'read_keys': false,
      })).expectStatus(200);
      expect((await read('events', narrow)).status, 401);
      await turnOn(f);
      (await read('events', narrow)).expectStatus(200);

      final busy = await fresh();
      var last = 200;
      for (var i = 0; i < 130 && last == 200; i++) {
        last = (await read('events', busy)).status;
      }
      expect(last, 429);
      // Others are not affected.
      (await read('events', narrow)).expectStatus(200);
      for (final bad in [
        {'days': 0},
        {'days': 731},
        {'scopes': <String>[]},
        {
          'scopes': ['users'],
        },
        {'name': ' '},
      ]) {
        expect((await create(leader, f.id, bad)).status, 400, reason: '$bad');
      }
      (await f.admin.delete('bands', f.id)).expectStatus(204);
      expect((await read('events', narrow)).status, 401);
    });
  });

  group('storage', () {
    Future<File> attach(BandFixture f, String song, List<int> bytes) async {
      final r = await f.admin.postMultipart(
        'attachments',
        {'id': uuid(), 'organization': f.orgId, 'song': song, 'name': 'Noten'},
        fileField: 'file',
        bytes: bytes,
        filename: 'noten.pdf',
        contentType: 'application/pdf',
      );
      r.expectStatus(200);
      final c = r.json['collectionId'];
      return File('${pb.dataDir}/storage/$c/${r.json['id']}/${r.json['file']}');
    }

    test('is shown by group, to admins only', () async {
      final f = await BandFixture.create(pb);
      final leader = await f.addLeader();
      Future<String> song(Object groups) async =>
          (await f.admin.post('songs', {
                'id': uuid(),
                'organization': f.orgId,
                'title': 'Lied',
                'share_groups': groups,
              })).json['id']
              as String;
      final a = _pdf('a'), b = _pdf('bb');
      await attach(f, await song([f.id]), a);
      await attach(f, await song('all'), b);
      final path = '/api/ssc/organizations/${f.orgId}/storage/groups';
      final r = await f.admin.send('GET', path);
      r.expectStatus(200);
      expect(r.json['used_bytes'], a.length + b.length);
      expect((r.json['all_groups'] as Map)['song_bytes'], b.length);
      final g = (r.json['groups'] as List).single as Map;
      expect(
        [g['name'], g['songs'], g['song_bytes']],
        ['The Band', 1, a.length],
      );
      for (final c in <Client>[leader, f.member, f.outsider]) {
        expect((await c.send('GET', path)).status, 404);
      }
      expect((await pb.guest.send('GET', path)).status, 401);
    });

    test(
      'equal files are stored once, and deleting one keeps the other',
      () async {
        final f = await BandFixture.create(pb);
        final song = (await f.createSong(f.admin))['id'] as String;
        final bytes = _pdf('gleich');
        final one = await attach(f, song, bytes);
        final two = await attach(f, song, bytes);
        final odd = await attach(f, song, _pdf('anders'));
        Future<String> inode(File x) async =>
            ((await Process.run('stat', ['-c', '%i', x.path])).stdout as String)
                .trim();
        expect(await inode(one), isNot(await inode(two)));
        final run = await pb.command(['dedupe']);
        expect(run.exitCode, 0, reason: '${run.stderr}');
        expect('${run.stdout}', contains('now shared: 1'));
        expect(await inode(one), await inode(two));
        expect(await inode(odd), isNot(await inode(one)));
        expect(
          '${(await pb.command(['dedupe'])).stdout}',
          contains('now shared: 0'),
        );

        final id = one.parent.uri.pathSegments.lastWhere((s) => s.isNotEmpty);
        (await f.admin.patch('attachments', id, {
          'deleted': true,
          'purged': true,
        })).expectStatus(200);
        expect(one.existsSync(), isFalse);
        expect(two.readAsBytesSync(), bytes);
        // The check knows nothing wrong about it.
        expect(
          '${(await pb.command(['check'])).stdout}',
          contains('Everything is fine'),
        );
      },
    );
  });
}
