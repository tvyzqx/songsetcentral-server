// Organizations and accounts for the operator (pb_hooks/lib/manage.js) and the
// three levels of the rule about copies (lib/copies.js); docs/VERWALTUNG.md.
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

String? _code(Response r) {
  final data = r.json['data'] as Map?;
  return data == null || data.isEmpty
      ? null
      : (data.values.first as Map)['code'] as String?;
}

void main() {
  late PocketBase pb;
  setUp(() async => pb = await PocketBase.start());
  tearDown(() => pb.stop());

  Future<Response> act(String action, Map<String, dynamic> body, {Client? as}) =>
      (as ?? pb.superuser).send(
        'POST',
        '/api/ssc/operator/$action',
        body: body,
      );
  Future<Map<String, dynamic>> done(
    String action,
    Map<String, dynamic> body,
  ) async {
    final r = await act(action, body);
    r.expectStatus(200);
    return r.json;
  }

  Future<Map<String, dynamic>> get(String path) async {
    final r = await pb.superuser.send('GET', '/api/ssc/operator/$path');
    r.expectStatus(200);
    return r.json;
  }

  Future<List<Map<String, dynamic>>> organizations() async =>
      ((await get('organizations'))['organizations'] as List)
          .cast<Map<String, dynamic>>();
  Future<Map<String, dynamic>> organization(String id) =>
      get('organizations/$id');
  Future<String> email(User u) async =>
      (await pb.superuser.view('users', u.id)).json['email'] as String;
  String? roleOf(Map<String, dynamic> org, User u) =>
      (org['peopleList'] as List)
              .cast<Map<String, dynamic>>()
              .where((p) => p['id'] == u.id)
              .firstOrNull?['role']
          as String?;

  const actions = [
    'organization-create',
    'organization-save',
    'organization-role',
    'organization-close',
    'organization-restore',
    'organization-purge',
    'organization-invitation',
    'password-link',
    'copies',
  ];

  test('only the operator: nobody else sees or changes anything', () async {
    final f = await BandFixture.create(pb);
    final leader = await f.addLeader();
    for (final c in <Client>[f.admin, leader, f.member, f.outsider, pb.guest]) {
      for (final path in [
        'organizations',
        'organizations/${f.orgId}',
        'accounts',
      ]) {
        final r = await c.send('GET', '/api/ssc/operator/$path');
        expect(r.status, anyOf(401, 403), reason: path);
        expect(r.raw.body, isNot(contains('The Band')));
      }
      for (final a in actions) {
        final r = await act(a, {
          'id': a == 'password-link' ? f.member.id : f.orgId,
          'name': 'Gekapert',
          'user': f.outsider.id,
          'role': 'admin',
          'mode': 'off',
          'confirm': 'The Band',
        }, as: c);
        expect(r.status, anyOf(401, 403), reason: a);
      }
    }
    final org = await organization(f.orgId);
    expect(org['name'], 'The Band');
    expect(org['deletedAt'], '');
    expect(roleOf(org, f.outsider), isNull);
    expect(await organizations(), hasLength(1));
  });

  test('names, roles and numbers, but no titles and no private library', () async {
    final f = await BandFixture.create(pb);
    await f.createSong(f.admin, title: 'Geheimer Titel');
    await done('private-libraries', {'mode': 'on'});
    final mine = await f.member.send('POST', '/api/ssc/private-library');
    mine.expectStatus(200);

    final all = await organizations();
    expect(all.single['id'], f.orgId);
    expect((all.single['groups'], all.single['people']), (1, 2));
    expect(
      ((all.single['admins'] as List).single as Map)['email'],
      await email(f.admin),
    );
    final org = await organization(f.orgId);
    expect((org['groupList'] as List).single, containsPair('name', 'The Band'));
    final member = (org['peopleList'] as List).cast<Map<String, dynamic>>().singleWhere(
      (p) => p['id'] == f.member.id,
    );
    expect(member['role'], 'member');
    expect(member['groups'], [
      {'name': 'The Band', 'role': 'member'},
    ]);

    // Not to be found, whichever way.
    final own = mine.json['organization'] as String;
    expect(
      (await pb.superuser.send(
        'GET',
        '/api/ssc/operator/organizations/$own',
      )).status,
      404,
    );
    for (final a in [
      'organization-save',
      'organization-role',
      'organization-close',
      'organization-purge',
    ]) {
      final r = await act(a, {
        'id': own,
        'name': 'x',
        'user': f.admin.id,
        'role': 'admin',
      });
      expect(r.status, 404, reason: a);
    }
    final accounts = await get('accounts?search=member');
    final found = (accounts['accounts'] as List).cast<Map<String, dynamic>>().single;
    expect((found['organizations'] as List), hasLength(1));
    for (final json in [all, org, accounts]) {
      for (final secret in ['Geheimer Titel', 'Private Bibliothek', own]) {
        expect('$json', isNot(contains(secret)));
      }
    }
  });

  test('a new organization: with an account, or by a link', () async {
    final f = await BandFixture.create(pb);
    final made = await done('organization-create', {
      'name': '  Musikschule  ',
      'email': await email(f.outsider),
    });
    final org = await organization(made['id'] as String);
    expect(org['name'], 'Musikschule');
    expect(roleOf(org, f.outsider), 'admin');
    // The new admin can work at once.
    (await f.outsider.post('bands', {
      'name': 'Anfänger',
      'organization': made['id'],
    })).expectStatus(200);

    for (final (body, code) in [
      ({'name': ' '}, 'validation_required'),
      ({'name': 'x' * 201}, 'validation_max_text_constraint'),
      ({'name': 'X', 'email': 'niemand@example.org'}, 'no_account'),
    ]) {
      final r = await act('organization-create', body);
      expect((r.status, _code(r)), (400, code));
    }
    expect(await organizations(), hasLength(2));

    final link =
        (await done('organization-create', {'name': 'Chor'}))['invitation']
            as Map;
    final open = ((await get('organizations'))['invitations'] as List).single;
    expect((open as Map)['name'], 'Chor');
    expect(
      (await done('organization-invitation', {'id': link['id']}))['url'],
      link['url'],
    );
    final token = Uri.parse(link['url'] as String).pathSegments.last;
    (await f.member.send(
      'POST',
      '/api/ssc/invites/$token/redeem',
    )).expectStatus(200);
    expect((await get('organizations'))['invitations'], isEmpty);
    expect([for (final o in await organizations()) o['name']], contains('Chor'));

    // Taken back: the link does nothing any more.
    final other =
        (await done('organization-create', {'name': 'Doch nicht'}))['invitation']
            as Map;
    await done('organization-invitation', {'id': other['id'], 'revoke': true});
    expect((await get('organizations'))['invitations'], isEmpty);
    final gone = Uri.parse(other['url'] as String).pathSegments.last;
    expect(
      (await f.member.send('POST', '/api/ssc/invites/$gone/redeem')).status,
      410,
    );
  });

  test('an invitation of a group is not the operator\'s to show', () async {
    final f = await BandFixture.create(pb);
    final made = await f.admin.send(
      'POST',
      '/api/ssc/invites',
      body: {'organization': f.orgId},
    );
    made.expectStatus(200);
    expect(
      (await act('organization-invitation', {'id': made.json['id']})).status,
      404,
    );
  });

  test('roles: the last admin stays, the log names the operator', () async {
    final f = await BandFixture.create(pb);
    Future<Response> role(User u, String role) =>
        act('organization-role', {'id': f.orgId, 'user': u.id, 'role': role});
    for (final r in ['member', 'remove']) {
      final refused = await role(f.admin, r);
      expect((refused.status, _code(refused)), (400, 'last_admin'));
    }
    expect(_code(await role(f.member, 'owner')), 'invalid_role');
    (await role(f.member, 'admin')).expectStatus(200);
    // Now there is another one; the first one also leaves the group.
    (await role(f.admin, 'remove')).expectStatus(200);
    var org = await organization(f.orgId);
    expect(roleOf(org, f.member), 'admin');
    expect(roleOf(org, f.admin), isNull);
    expect(
      (await f.membershipOf(f.admin))['deleted'],
      isTrue,
    );
    // Back in, by the address.
    await done('organization-role', {
      'id': f.orgId,
      'email': await email(f.admin),
      'role': 'librarian',
    });
    org = await organization(f.orgId);
    expect(roleOf(org, f.admin), 'librarian');

    final log = await f.member.list('audit_log');
    expect(
      {for (final e in log) e['action']},
      containsAll(['role_changed', 'member_removed', 'member_added']),
    );
    expect(
      log
          .where((e) => e['action'] != 'group_created')
          .every((e) => (e['details'] as Map)['operator'] == true),
      isTrue,
    );
  });

  test('name, space and rules; closing, restoring, deleting for good', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin, title: 'Bleibt');
    await done('organization-save', {
      'id': f.orgId,
      'name': 'Neuer Name',
      'limit_mb': 5,
      'copies': 'no',
      'private_libraries': true,
    });
    var org = await organization(f.orgId);
    expect(
      (org['name'], org['limitMb'], org['limitBytes'], org['copies']),
      ('Neuer Name', 5, 5 * 1024 * 1024, 'no'),
    );
    expect((org['privateLibraries'], org['guestSets']), (true, false));
    await done('organization-save', {'id': f.orgId, 'limit_mb': ''});
    org = await organization(f.orgId);
    expect((org['limitMb'], org['name']), (null, 'Neuer Name'));
    for (final (body, code) in [
      ({'limit_mb': -1}, 'invalid_limit'),
      ({'limit_mb': 1.5}, 'invalid_limit'),
      ({'copies': 'vielleicht'}, 'invalid_mode'),
      ({'name': ''}, 'validation_required'),
    ]) {
      final r = await act('organization-save', {'id': f.orgId, ...body});
      expect((r.status, _code(r)), (400, code));
    }

    final early = await act('organization-purge', {
      'id': f.orgId,
      'confirm': 'Neuer Name',
    });
    expect(_code(early), 'not_closed');
    await done('organization-close', {'id': f.orgId});
    expect((await organization(f.orgId))['deletedAt'], isNotEmpty);
    expect((await f.member.view('songs', song['id'] as String)).status, 404);
    expect(
      _code(await act('organization-save', {'id': f.orgId, 'name': 'x'})),
      'closed',
    );
    await done('organization-restore', {'id': f.orgId});
    (await f.member.view('songs', song['id'] as String)).expectStatus(200);

    await done('organization-close', {'id': f.orgId});
    expect(
      _code(
        await act('organization-purge', {'id': f.orgId, 'confirm': 'Falsch'}),
      ),
      'confirm_missing',
    );
    await done('organization-purge', {
      'id': f.orgId,
      'confirm': 'Neuer Name',
    });
    expect(await organizations(), isEmpty);
    expect(await pb.superuser.list('songs'), isEmpty);
    // The accounts stay.
    expect((await get('accounts'))['total'], 3);
  });

  test('accounts: searching, and a link for a new password', () async {
    final f = await BandFixture.create(pb);
    expect((await get('accounts?search=%25'))['total'], 0);
    expect((await get('accounts?search=OUTSIDER'))['total'], 1);
    expect((await get('accounts?page=2'))['accounts'], isEmpty);
    final made = await done('password-link', {'id': f.member.id});
    expect(made['minutes'], greaterThan(0));
    final path = Uri.parse(made['url'] as String).path;
    (await pb.guest.send('GET', path)).expectStatus(200);
    expect((await act('password-link', {'id': 'x'})).status, 404);
  });

  test('copies: the operator first, then the organization', () async {
    final f = await BandFixture.create(pb);
    Future<Object?> rule(User who) async =>
        (await who.view('organizations', f.orgId)).json['copies_rule'];
    Future<Object?> mode() async =>
        (await pb.guest.send('GET', '/api/ssc/config')).json['copies'];

    // As it was before there was a choice.
    expect(await mode(), 'organizations');
    expect(await rule(f.member), 'groups');
    (await f.admin.patch('organizations', f.orgId, {
      'copies': 'no',
    })).expectStatus(200);
    expect(await rule(f.member), 'no');
    final before =
        (await f.member.view('organizations', f.orgId)).json['revision'] as int;
    await done('copies', {'mode': 'on'});
    expect((await mode(), await rule(f.member)), ('on', 'yes'));
    // The apps notice it.
    expect(
      (await f.member.view('organizations', f.orgId)).json['revision'],
      greaterThan(before),
    );
    await done('copies', {'mode': 'off'});
    (await f.admin.patch('organizations', f.orgId, {
      'copies': 'yes',
    })).expectStatus(200);
    expect(await rule(f.admin), 'no');
    await done('copies', {'mode': 'organizations'});
    expect(await rule(f.member), 'yes');

    // Members and leaders of a group do not decide it, nor does a made up
    // value go in.
    for (final who in [f.member, await f.addLeader(), f.outsider]) {
      expect(
        (await who.patch('organizations', f.orgId, {'copies': 'no'})).status,
        404,
      );
    }
    expect(
      (await f.admin.patch('organizations', f.orgId, {'copies': 'x'})).status,
      400,
    );
    expect(_code(await act('copies', {'mode': 'x'})), 'invalid_mode');
    expect(await rule(f.member), 'yes');
    final log = await f.admin.list('audit_log');
    expect(
      [
        for (final e in log)
          if (e['action'] == 'rule_changed') (e['details'] as Map)['to'],
      ],
      containsAll(['no', 'yes']),
    );
  });
}
