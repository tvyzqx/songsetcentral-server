// The access fields on the users (migration 1800200000): nobody can read,
// write or probe them, and they follow every change of a membership.
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

const _fields = [
  'acc_orgs',
  'acc_org_admin',
  'acc_org_librarian',
  'acc_org_manage',
  'acc_bands',
  'acc_band_admin',
  'acc_band_planner',
  'acc_lead_orgs',
  'acc_set_orgs',
];

void main() {
  late PocketBase pb;
  late BandFixture f;
  late BandFixture other;

  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    other = await BandFixture.create(pb);
  });
  tearDownAll(() => pb.stop());

  Future<Map<String, String>> fields(User user) async {
    final json = (await pb.superuser.view('users', user.id)).json;
    return {for (final n in _fields) n: json[n] as String};
  }

  test('nobody gives themselves rights', () async {
    final before = await fields(f.member);
    for (final name in _fields) {
      final value = name.contains('band') ? other.id : other.orgId;
      await f.member.patch('users', f.member.id, {
        name: value,
        'nickname': 'x$name',
      });
      await f.admin.patch('users', f.member.id, {name: value});
    }
    expect(await fields(f.member), before);
    expect((await f.member.view('organizations', other.orgId)).status, 404);
    // Not while signing up either.
    final email = 'new-${DateTime.now().microsecondsSinceEpoch}@example.test';
    final r = await pb.guest.post('users', {
      'email': email,
      'password': 'password-123',
      'passwordConfirm': 'password-123',
      'first_name': 'N',
      'last_name': 'N',
      for (final n in _fields) n: '${other.orgId},${other.id}',
    });
    r.expectStatus(200);
    final stored = (await pb.superuser.view(
      'users',
      r.json['id'] as String,
    )).json;
    for (final n in _fields) {
      expect(stored[n], '', reason: n);
    }
  });

  test('nobody reads or probes them', () async {
    for (final user in [f.member, f.admin]) {
      final own = (await user.view('users', user.id)).json;
      for (final n in _fields) {
        expect(own.containsKey(n), isFalse, reason: n);
      }
    }
    final r = await f.member.send(
      'GET',
      '/api/collections/users/records?filter='
          '${Uri.encodeQueryComponent('acc_orgs ~ "${f.orgId}"')}',
    );
    expect(r.status, 400);
  });

  test('they follow every change', () async {
    final user = await pb.signUp('Changes');
    final org = await BandFixture.addOrgMember(pb, f.orgId, user);
    expect((await fields(user))['acc_orgs'], f.orgId);
    expect((await fields(user))['acc_bands'], '');
    final m = await BandFixture.addMember(pb, f.id, user);
    expect((await fields(user))['acc_bands'], f.id);
    (await f.admin.patch('memberships', m['id'], {
      'role': 'admin',
    })).expectStatus(200);
    var now = await fields(user);
    expect(now['acc_band_admin'], f.id);
    expect(now['acc_lead_orgs'], f.orgId);
    (await f.admin.patch('memberships', m['id'], {
      'role': 'planner',
    })).expectStatus(200);
    now = await fields(user);
    expect(now['acc_band_admin'], '');
    expect(now['acc_lead_orgs'], '');
    expect(now['acc_set_orgs'], f.orgId);
    (await f.admin.patch('org_memberships', org['id'], {
      'role': 'librarian',
    })).expectStatus(200);
    expect((await fields(user))['acc_org_manage'], f.orgId);
    // Removed from the organization: the group goes with it.
    (await f.admin.patch('org_memberships', org['id'], {
      'deleted': true,
    })).expectStatus(200);
    expect((await fields(user)).values.toSet(), {''});
    expect(await user.list('bands'), isEmpty);
  });

  test('a deleted group gives no rights, a restored one does', () async {
    final leader = await other.addLeader();
    expect((await fields(leader))['acc_lead_orgs'], other.orgId);
    (await other.admin.delete('bands', other.id)).expectStatus(204);
    var now = await fields(leader);
    expect(now['acc_lead_orgs'], '');
    expect(now['acc_bands'], '');
    (await other.admin.patch('bands', other.id, {
      'deleted': false,
    })).expectStatus(200);
    now = await fields(leader);
    expect(now['acc_lead_orgs'], other.orgId);
    expect(now['acc_band_admin'], other.id);
  });
}
