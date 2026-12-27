// The three switches of 0.1.10: private libraries (operator, organizations,
// person), copies when leaving a group and the notice when sharing
// (pb_hooks/lib/private.js, docs/MEINE-BIBLIOTHEK.md).
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

const _route = '/api/ssc/private-library';

String? _code(Response r, String field) =>
    ((r.json['data'] as Map?)?[field] as Map?)?['code'] as String?;

void main() {
  late PocketBase pb;
  setUp(() async => pb = await PocketBase.start());
  tearDown(() => pb.stop());

  Future<Map<String, dynamic>> operator(Map<String, dynamic> body) async {
    final r = await pb.superuser.send(
      'POST',
      '/api/ssc/operator/private-libraries',
      body: body,
    );
    r.expectStatus(200);
    return r.json;
  }

  Future<Map<String, dynamic>> info(Client who) async {
    final r = await who.send('GET', _route);
    r.expectStatus(200);
    return r.json;
  }

  Future<Map<String, dynamic>> start(Client who) async {
    final r = await who.send('POST', _route);
    r.expectStatus(200);
    return r.json;
  }

  Future<Response> song(User who, Map<String, dynamic> library) =>
      who.post('songs', {
        'id': uuid(),
        'organization': library['organization'],
        'title': 'Nur meins',
        'share_groups': [library['band']],
      });

  Future<void> allowIn(BandFixture f, bool on) async => (await f.admin.patch(
    'organizations',
    f.orgId,
    {'private_libraries': on},
  )).expectStatus(200);

  test(
    'off at first; the operator turns it on, the person starts it',
    () async {
      final f = await BandFixture.create(pb);
      expect(
        (await pb.guest.send(
          'GET',
          '/api/ssc/config',
        )).json['privateLibraries'],
        'off',
      );
      // An organization alone cannot allow it.
      await allowIn(f, true);
      expect(await info(f.member), {
        'mode': 'off',
        'allowed': false,
        'active': false,
      });
      final refused = await f.member.send('POST', _route);
      expect(refused.status, 403);
      expect(_code(refused, 'private_library'), 'private_not_allowed');

      await operator({'mode': 'on'});
      expect((await info(f.outsider))['allowed'], isTrue);
      expect((await info(f.outsider))['active'], isFalse);
      final mine = await start(f.outsider);
      expect(mine['active'], isTrue);
      expect(mine['until'], '');
      // A second device asks at the same moment.
      final again = await Future.wait([start(f.outsider), start(f.outsider)]);
      expect(
        {for (final a in again) a['organization']},
        {mine['organization']},
      );
      (await song(f.outsider, mine)).expectStatus(200);
    },
  );

  test('nobody else sees it or gets in', () async {
    final f = await BandFixture.create(pb);
    await operator({'mode': 'on'});
    final mine = await start(f.member);
    final made = await song(f.member, mine);
    made.expectStatus(200);
    // A version is one to choose, it does not replace the song.
    final version = await f.member.post('song_versions', {
      'id': uuid(),
      'band': mine['band'],
      'song': made.json['id'],
      'name': 'Tief',
    });
    version.expectStatus(200);
    expect(version.json['is_default'], isFalse);
    for (final other in [f.admin, f.outsider]) {
      expect(
        (await other.view(
          'organizations',
          mine['organization'] as String,
        )).status,
        404,
      );
      expect(
        (await other.view('songs', made.json['id'] as String)).status,
        404,
      );
      expect(await other.list('songs'), isEmpty);
    }
    final invite = await f.member.send(
      'POST',
      '/api/ssc/invites',
      body: {'organization': mine['organization'], 'band': mine['band']},
    );
    expect(_code(invite, 'organization'), 'private_library');
    // Not even the administration makes a group of it.
    expect(
      (await pb.superuser.post('org_memberships', {
        'organization': mine['organization'],
        'user': f.admin.id,
        'role': 'member',
      })).status,
      400,
    );
    expect(
      (await f.member.post('bands', {
        'name': 'Noch eine',
        'organization': mine['organization'],
      })).status,
      400,
    );
    expect(
      (await f.member.delete('bands', mine['band'] as String)).status,
      400,
    );
    // Nor can anybody pretend.
    for (final body in [
      {'personal': true},
      {'owner': f.outsider.id},
      {'private_until': ''},
    ]) {
      expect((await f.admin.patch('organizations', f.orgId, body)).status, 404);
      expect(
        (await f.outsider.post('organizations', {'name': 'X', ...body})).status,
        400,
      );
    }
  });

  test('organizations decide: one that allows it is enough', () async {
    final a = await BandFixture.create(pb);
    final b = await BandFixture.create(pb);
    await BandFixture.addMember(pb, b.id, a.member);
    await operator({'mode': 'organizations'});
    expect((await info(a.member))['allowed'], isFalse);
    // Only its admins.
    expect(
      (await a.member.patch('organizations', a.orgId, {
        'private_libraries': true,
      })).status,
      404,
    );
    await allowIn(a, true);
    await allowIn(b, true);
    expect((await info(a.member))['allowed'], isTrue);
    expect((await info(a.outsider))['allowed'], isFalse);
    final mine = await start(a.member);

    await allowIn(a, false);
    expect((await info(a.member))['until'], '');
    // Leaving the last one that allows it.
    final membership = (await pb.superuser.list(
      'org_memberships',
      filter: 'organization = "${b.orgId}" && user = "${a.member.id}"',
    )).single;
    (await b.admin.patch('org_memberships', membership['id'] as String, {
      'deleted': true,
    })).expectStatus(200);
    final ending = await info(a.member);
    expect(ending['allowed'], isFalse);
    final until = DateTime.parse(
      (ending['until'] as String).replaceFirst(' ', 'T'),
    );
    expect(
      until.difference(DateTime.now()).inHours,
      inInclusiveRange(29 * 24, 30 * 24),
    );
    // Its own private library does not allow itself.
    expect(
      (await a.member.patch('organizations', mine['organization'] as String, {
        'private_libraries': true,
      })).status,
      403,
    );

    // Any permission ends the 30 days.
    await allowIn(a, true);
    expect((await info(a.member))['until'], '');
    // An organization that closes no longer allows anything; one that comes
    // back does.
    (await a.admin.delete('organizations', a.orgId)).expectStatus(204);
    expect((await info(a.member))['until'], isNot(''));
    (await a.admin.patch('organizations', a.orgId, {
      'deleted': false,
    })).expectStatus(200);
    expect((await info(a.member))['until'], '');
  });

  test('30 days of reading only, then gone', () async {
    final f = await BandFixture.create(pb);
    await operator({'mode': 'on'});
    final mine = await start(f.member);
    final made = await song(f.member, mine);
    final songId = made.json['id'] as String;
    await operator({'mode': 'off'});

    expect((await f.member.view('songs', songId)).status, 200);
    for (final r in [
      await song(f.member, mine),
      await f.member.patch('songs', songId, {
        'title': 'Neu',
        'revision': made.json['revision'],
      }),
      await f.member.post('setlists', {
        'id': uuid(),
        'band': mine['band'],
        'name': 'S',
        'items': <Object>[],
      }),
      await f.member.patch('bands', mine['band'] as String, {'name': 'X'}),
    ]) {
      expect(r.status, 403);
      expect(_code(r, 'private_library'), 'private_ended');
    }
    // The person's groups are not touched.
    expect((await f.admin.patch('bands', f.id, {'name': 'Geht'})).status, 200);

    Future<void> daily() async {
      (await pb.superuser.send(
        'POST',
        '/api/crons/ssc_private_libraries',
      )).expectStatus(204);
      await Future<void>.delayed(const Duration(milliseconds: 500));
    }

    await daily();
    expect((await info(f.member))['active'], isTrue);
    (await pb.superuser.patch('organizations', mine['organization'] as String, {
      'private_until': '2020-01-01 00:00:00.000Z',
    })).expectStatus(200);
    await daily();
    expect((await info(f.member))['active'], isFalse);
    expect((await pb.superuser.view('songs', songId)).status, 404);
    // Starting anew works.
    await operator({'mode': 'on'});
    expect(
      (await start(f.member))['organization'],
      isNot(mine['organization']),
    );
  });

  test(
    'deleting at once: only the operator, confirmed, only what ended',
    () async {
      final f = await BandFixture.create(pb);
      await operator({'mode': 'organizations'});
      await allowIn(f, true);
      await start(f.member);
      final g = await BandFixture.create(pb);
      await allowIn(g, true);
      await start(g.member);
      await allowIn(f, false);

      final unconfirmed = await pb.superuser.send(
        'POST',
        '/api/ssc/operator/private-libraries',
        body: {'delete_now': true},
      );
      expect(_code(unconfirmed, 'confirm'), 'confirm_missing');
      for (final who in <Client>[pb.guest, f.admin]) {
        expect(
          (await who.send(
            'POST',
            '/api/ssc/operator/private-libraries',
            body: {'delete_now': true, 'confirm': 'delete'},
          )).status,
          anyOf(401, 403),
        );
      }
      final before = (await pb.superuser.send(
        'GET',
        '/api/ssc/operator/status',
      )).json;
      expect((before['privateLibraries'] as Map)['count'], 2);
      expect((before['privateLibraries'] as Map)['ending'], 1);
      expect((before['counts'] as Map)['organizations'], 2);
      expect((before['counts'] as Map)['groups'], 2);

      final r = await operator({'delete_now': true, 'confirm': 'delete'});
      expect(r['deleted'], 1);
      expect(r['mode'], 'organizations');
      expect((await info(f.member))['active'], isFalse);
      expect((await info(g.member))['active'], isTrue);
    },
  );

  test('space per person, and settings that make no sense', () async {
    final f = await BandFixture.create(pb);
    await operator({'mode': 'on', 'limit_mb': 7});
    expect((await start(f.member))['limitBytes'], 7 * 1024 * 1024);
    for (final body in [
      {'mode': 'vielleicht'},
      {'limit_mb': 0},
      {'limit_mb': 'viel'},
    ]) {
      expect(
        (await pb.superuser.send(
          'POST',
          '/api/ssc/operator/private-libraries',
          body: body,
        )).status,
        400,
      );
    }
    expect((await operator({}))['limitMb'], 7);
    expect((await operator({}))['mode'], 'on');
  });

  test('the person deletes it, alone or with the account', () async {
    final f = await BandFixture.create(pb);
    await operator({'mode': 'on'});
    final first = await start(f.member);
    (await song(f.member, first)).expectStatus(200);
    (await f.member.send('DELETE', _route)).expectStatus(204);
    expect((await info(f.member))['active'], isFalse);
    (await f.member.send('DELETE', _route)).expectStatus(204);

    final second = await start(f.member);
    (await song(f.member, second)).expectStatus(200);
    // Being its only admin is not in the way of leaving.
    (await f.member.send(
      'DELETE',
      '/api/collections/users/records/${f.member.id}',
      body: {'password': 'password-123'},
    )).expectStatus(204);
    expect(await pb.superuser.list('songs'), isEmpty);
    expect(
      await pb.superuser.list(
        'organizations',
        filter: 'personal = true && purged = false',
      ),
      isEmpty,
    );
  });

  test(
    'an older app closes it like an organization; starting brings it back',
    () async {
      final f = await BandFixture.create(pb);
      await operator({'mode': 'on'});
      final mine = await start(f.member);
      (await f.member.delete(
        'organizations',
        mine['organization'] as String,
      )).expectStatus(204);
      expect((await info(f.member))['active'], isFalse);
      expect((await start(f.member))['organization'], mine['organization']);
    },
  );

  test('copies and the notice: the lead of the group decides', () async {
    final f = await BandFixture.create(pb);
    final leader = await f.addLeader();
    final fresh = (await f.member.view('bands', f.id)).json;
    // Empty = by the kind of the group.
    expect([fresh['leave_copies'], fresh['share_notice']], ['', '']);
    final r = await leader.patch('bands', f.id, {
      'leave_copies': 'no',
      'share_notice': 'yes',
    });
    r.expectStatus(200);
    expect((await f.member.view('bands', f.id)).json['leave_copies'], 'no');
    expect(
      (await f.member.patch('bands', f.id, {'leave_copies': 'yes'})).status,
      404,
    );
    expect(
      (await leader.patch('bands', f.id, {
        'leave_copies': 'vielleicht',
      })).status,
      400,
    );
    // An older app changes something else.
    (await leader.patch('bands', f.id, {'name': 'Neu'})).expectStatus(200);
    expect((await f.member.view('bands', f.id)).json['leave_copies'], 'no');
  });
}
