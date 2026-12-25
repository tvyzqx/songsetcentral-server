// Songs shared per group (docs/KONZEPT.md section 4), directly through the
// API: what each person sees, and that a device learns about withdrawal,
// leaving and sharing again.
import 'dart:convert';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

final _pdf = utf8.encode('%PDF-1.4\n%%EOF\n');

void main() {
  late PocketBase pb;
  // Organization `f` with the groups A (f.id) and B.
  late BandFixture f;
  late String a;
  late String b;
  late User inA; // member of A only
  late User inB; // member of B only
  late User inBoth;
  late User leaderA; // leads A, no other role
  late User librarian; // in no group
  late User plain; // in the organization, in no group
  late BandFixture other; // another organization

  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    a = f.id;
    final second = await f.admin.post('bands', {
      'name': 'B',
      'organization': f.orgId,
    });
    second.expectStatus(200);
    b = second.json['id'] as String;
    inA = f.member;
    inB = await pb.signUp('B');
    await BandFixture.addMember(pb, b, inB);
    inBoth = await pb.signUp('Both');
    await BandFixture.addMember(pb, a, inBoth);
    await BandFixture.addMember(pb, b, inBoth);
    leaderA = await f.addLeader();
    librarian = await pb.signUp('Librarian');
    await BandFixture.addOrgMember(pb, f.orgId, librarian, role: 'librarian');
    plain = await pb.signUp('Plain');
    await BandFixture.addOrgMember(pb, f.orgId, plain);
    other = await BandFixture.create(pb);
  });
  tearDownAll(() => pb.stop());

  Future<Response> create(User user, Object? groups, {String? org}) =>
      user.post('songs', {
        'id': uuid(),
        'organization': org ?? f.orgId,
        'title': 'Song',
        'chordpro': '[C]La',
        'share_groups': ?groups,
      });

  Future<String> song(Object? groups, {User? by}) async {
    final r = await create(by ?? f.admin, groups);
    r.expectStatus(200);
    return r.json['id'] as String;
  }

  Future<bool> sees(Client user, String id) async {
    final view = (await user.view('songs', id)).status == 200;
    final listed = (await user.list('songs')).any((s) => s['id'] == id);
    expect(listed, view, reason: 'list and view differ');
    return view;
  }

  Future<Map<String, dynamic>?> shareOf(
    User user,
    String id,
    String band,
  ) async {
    final list = await user.list(
      'song_shares',
      filter: 'song = "$id" && band = "$band"',
    );
    return list.isEmpty ? null : list.single;
  }

  Future<void> setDeleted(User by, String share, bool deleted) async =>
      (await by.patch('song_shares', share, {
        'deleted': deleted,
      })).expectStatus(200);

  test(
    'a song for one group is seen by its members and the managers',
    () async {
      final id = await song([a]);
      for (final user in [inA, inBoth, leaderA, librarian, f.admin]) {
        expect(await sees(user, id), isTrue);
      }
      for (final user in [inB, plain, other.admin, other.member, f.outsider]) {
        expect(await sees(user, id), isFalse);
      }
      expect((await Client(pb).view('songs', id)).status, 404);
      expect((await Client(pb).list('songs')), isEmpty);
    },
  );

  test('a song for all groups is seen by the whole organization', () async {
    final id = await song('all');
    for (final user in [inA, inB, plain, librarian]) {
      expect(await sees(user, id), isTrue);
    }
    expect(await sees(other.admin, id), isFalse);
  });

  test('a song for no group is seen by the managers only', () async {
    final id = await song(<String>[]);
    expect(await sees(librarian, id), isTrue);
    for (final user in [inA, inB, leaderA, plain]) {
      expect(await sees(user, id), isFalse);
    }
  });

  test('files follow the song', () async {
    final id = await song([a]);
    final up = await f.admin.postMultipart(
      'attachments',
      {'id': uuid(), 'organization': f.orgId, 'song': id, 'name': 'S'},
      fileField: 'file',
      bytes: _pdf,
      filename: 's.pdf',
      contentType: 'application/pdf',
    );
    up.expectStatus(200);
    final file = '/api/files/attachments/${up.json['id']}/${up.json['file']}';
    Future<int> download(User user) async {
      final token = await user.send('POST', '/api/files/token');
      return (await user.send(
        'GET',
        '$file?token=${token.json['token']}',
      )).status;
    }

    expect(await download(inA), 200);
    expect(await download(inB), 404);
    expect((await inB.view('attachments', up.json['id'])).status, 404);
    final share = (await shareOf(f.admin, id, a))!;
    await setDeleted(f.admin, share['id'], true);
    expect(await download(inA), 404);
    expect((await inA.view('attachments', up.json['id'])).status, 404);
    expect(await download(librarian), 200);
  });

  test('withdrawal reaches the members as a deleted share, sharing again '
      'brings the song back with a new revision', () async {
    final id = await song([a, b]);
    final before = (await inA.view('songs', id)).json;
    final share = (await shareOf(inA, id, a))!;
    // A member of A does not see the share for B.
    expect(await shareOf(inA, id, b), isNull);

    await setDeleted(librarian, share['id'], true);
    expect(await sees(inA, id), isFalse);
    // Still shared with B.
    expect(await sees(inB, id), isTrue);
    expect(await sees(inBoth, id), isTrue);
    final delta = await inA.list(
      'song_shares',
      filter: 'revision > ${share['revision']} && song = "$id"',
    );
    expect(delta.single['id'], share['id']);
    expect(delta.single['deleted'], isTrue);

    await setDeleted(librarian, share['id'], false);
    expect(await sees(inA, id), isTrue);
    final again = (await inA.view('songs', id)).json;
    expect(again['revision'], greaterThan(before['revision'] as int));
    // Sharing is no change of the song: no conflict for people who edit it.
    expect(again['content_revision'], before['content_revision']);
    expect(again['updated_by'], before['updated_by']);
  });

  test('leaving a group takes its songs, not those of another group', () async {
    final onlyA = await song([a]);
    final both = await song([a, b]);
    final user = await pb.signUp('Leaves');
    final m = await BandFixture.addMember(pb, a, user);
    await BandFixture.addMember(pb, b, user);
    expect(await sees(user, onlyA), isTrue);
    (await user.patch('memberships', m['id'] as String, {
      'deleted': true,
    })).expectStatus(200);
    expect(await sees(user, onlyA), isFalse);
    expect(await sees(user, both), isTrue);
    expect(await shareOf(user, onlyA, a), isNull);
    // The device learns it from the own membership, which stays readable.
    final own = await user.view('memberships', m['id'] as String);
    own.expectStatus(200);
    expect(own.json['deleted'], isTrue);
  });

  test('removed from the organization, a person sees nothing', () async {
    final id = await song('all');
    final user = await pb.signUp('Removed');
    await BandFixture.addMember(pb, a, user);
    expect(await sees(user, id), isTrue);
    final m = await pb.superuser.list(
      'org_memberships',
      filter: 'user = "${user.id}"',
    );
    (await f.admin.patch('org_memberships', m.single['id'] as String, {
      'deleted': true,
    })).expectStatus(200);
    expect(await sees(user, id), isFalse);
    expect(await user.list('song_shares'), isEmpty);
    expect(await user.list('song_versions'), isEmpty);
  });

  test('a deleted song stays visible as a tombstone for its groups', () async {
    final id = await song([a]);
    final s = (await f.admin.view('songs', id)).json;
    (await f.admin.patch('songs', id, {
      'deleted': true,
      'revision': s['revision'],
    })).expectStatus(200);
    final seen = await inA.view('songs', id);
    seen.expectStatus(200);
    expect(seen.json['deleted'], isTrue);
    expect(await sees(inB, id), isFalse);
  });

  group('leaders', () {
    test('share their own songs with the groups they lead only', () async {
      final own = await song(null, by: leaderA);
      expect(await sees(inA, own), isTrue);
      expect(await sees(inB, own), isFalse);
      expect((await create(leaderA, 'all')).status, 400);
      expect((await create(leaderA, [a, b])).status, 400);
      expect((await create(leaderA, <String>[])).status, 400);

      Future<int> share(User by, String songId, Object? band) async =>
          (await by.post('song_shares', {
            'id': uuid(),
            'organization': f.orgId,
            'song': songId,
            if (band != null) 'band': band else 'all_groups': true,
          })).status;
      expect(await share(leaderA, own, b), 400);
      expect(await share(leaderA, own, null), 400);
      final foreign = await song([b]);
      expect(await share(leaderA, foreign, a), 400);
      expect(await sees(leaderA, foreign), isFalse);
      // A leader of both groups may.
      final leaderBoth = await pb.signUp('LeaderBoth');
      await BandFixture.addMember(pb, a, leaderBoth, role: 'admin');
      await BandFixture.addMember(pb, b, leaderBoth, role: 'admin');
      final third = await song([a], by: leaderBoth);
      expect(await share(leaderBoth, third, b), 200);
      expect(await sees(inB, third), isTrue);
    });

    test('lose a song that was withdrawn from their group', () async {
      final own = await song([a], by: leaderA);
      final share = (await shareOf(leaderA, own, a))!;
      await setDeleted(librarian, share['id'], true);
      expect(await sees(leaderA, own), isFalse);
      final r = await leaderA.patch('songs', own, {
        'title': 'Mine',
        'revision': 999999,
      });
      expect(r.status, 404);
      expect((await pb.superuser.view('songs', own)).json['title'], 'Song');
    });
  });

  test('members, planners and strangers cannot share or withdraw', () async {
    final id = await song([a]);
    final share = (await shareOf(f.admin, id, a))!;
    final planner = await f.addPlanner();
    for (final user in <Client>[
      inA,
      planner,
      plain,
      inB,
      other.admin,
      f.outsider,
      leaderA,
      Client(pb),
    ]) {
      final add = await user.post('song_shares', {
        'id': uuid(),
        'organization': f.orgId,
        'song': id,
        'band': b,
      });
      expect(add.status, anyOf(400, 401, 403, 404));
      final withdraw = await user.patch('song_shares', share['id'], {
        'deleted': true,
      });
      expect(withdraw.status, anyOf(400, 401, 403, 404));
      expect(
        (await user.delete('song_shares', share['id'])).status,
        anyOf(400, 401, 403, 404),
      );
    }
    final now = await pb.superuser.list('song_shares', filter: 'song = "$id"');
    expect(now.single['deleted'], isFalse);
  });

  test('nothing crosses the border of an organization', () async {
    final id = await song([a]);
    // A group of another organization, also by its own admin.
    for (final user in [f.admin, other.admin]) {
      for (final org in [f.orgId, other.orgId]) {
        final r = await user.post('song_shares', {
          'id': uuid(),
          'organization': org,
          'song': id,
          'band': other.id,
        });
        expect(r.status, 400, reason: '$r');
      }
    }
    expect((await create(f.admin, [other.id])).status, 400);
    final moved = (await shareOf(f.admin, id, a))!;
    (await f.admin.patch('song_shares', moved['id'], {
      'band': b,
    })).expectStatus(404);
  });

  test('clients cannot write the fields the rules use', () async {
    final id = await song([a]);
    final s = (await f.admin.view('songs', id)).json;
    expect(s.containsKey('groups'), isFalse);
    expect(s.containsKey('all_groups'), isFalse);
    (await f.admin.patch('songs', id, {
      'all_groups': true,
      'groups': [b],
      'title': 'New',
      'revision': s['revision'],
    })).expectStatus(200);
    expect(await sees(inB, id), isFalse);
    expect(await sees(inA, id), isTrue);
    final r = await f.admin.post('songs', {
      'id': uuid(),
      'organization': f.orgId,
      'title': 'X',
      'share_groups': [a],
      'all_groups': true,
    });
    r.expectStatus(200);
    expect(await sees(inB, r.json['id'] as String), isFalse);
  });

  test('personal data needs a song the person sees', () async {
    final id = await song([b]);
    for (final (collection, data) in [
      ('overlays', {'data': <String, dynamic>{}}),
      ('annotations', {'data': <String, dynamic>{}}),
      ('song_reports', {'organization': f.orgId, 'category': 'chords'}),
    ]) {
      final r = await inA.post(collection, {
        'id': uuid(),
        if (collection != 'song_reports') 'user': inA.id,
        'song': id,
        ...data,
      });
      expect(r.status, 400, reason: collection);
    }
  });

  test('a restored group gets its songs back', () async {
    final g = await BandFixture.create(pb);
    final s = await g.admin.post('songs', {
      'id': uuid(),
      'organization': g.orgId,
      'title': 'S',
      'share_groups': [g.id],
    });
    final id = s.json['id'] as String;
    (await g.admin.delete('bands', g.id)).expectStatus(204);
    expect(await sees(g.member, id), isFalse);
    (await g.admin.patch('bands', g.id, {'deleted': false})).expectStatus(200);
    expect(await sees(g.member, id), isTrue);
  });

  test('songs from before the sharing stay visible for everyone', () async {
    var old = await PocketBase.start(
      migrationsBefore: '1800100000_shares_and_versions.js',
    );
    addTearDown(() => old.stop());
    final g = await BandFixture.create(old);
    final r = await old.superuser.post('songs', {
      'id': uuid(),
      'organization': g.orgId,
      'title': 'Old',
    });
    r.expectStatus(200);
    old = await old.upgrade();
    final member = await signIn(old, g.member);
    expect(await sees(member, r.json['id'] as String), isTrue);
    expect((await member.list('song_shares')).single['all_groups'], isTrue);
  });
}
