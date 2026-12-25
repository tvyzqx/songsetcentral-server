import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// Sets of the other bands of the organization, read-only (ADR-0081, #1677).
void main() {
  late PocketBase pb;

  setUpAll(() async => pb = await PocketBase.start());
  tearDownAll(() => pb.stop());

  const path = '/api/ssc/org-sets';

  String date(DateTime d) => DateTime.utc(
    d.year,
    d.month,
    d.day,
  ).toIso8601String().replaceFirst('T', ' ');

  final now = DateTime.now().toUtc();
  final today = DateTime.utc(now.year, now.month, now.day);
  // Dart normalizes month and day overflow, so these stay valid dates.
  final justInside = DateTime.utc(today.year, today.month - 12, today.day + 2);
  final justOutside = DateTime.utc(today.year, today.month - 12, today.day - 2);
  final lastMonth = today.subtract(const Duration(days: 30));
  final nextMonth = today.add(const Duration(days: 30));

  /// Organization `f` with band `f.id` and a second band `other`, whose sets
  /// the leaders and planners of `f.id` see.
  late BandFixture f;
  late String other;
  late String song;
  late Map<String, String> sets; // name → id, all in `other`

  Future<String> createBand(String name) async {
    final r = await f.admin.post('bands', {
      'name': name,
      'organization': f.orgId,
    });
    r.expectStatus(200);
    return r.json['id'] as String;
  }

  Future<String> createSet(
    String band,
    String name, {
    DateTime? gig,
    List<Object?>? items,
    Map<String, dynamic> extra = const {},
  }) async {
    final r = await f.admin.post('setlists', {
      'id': uuid(),
      'band': band,
      'name': name,
      'gig_date': ?(gig == null ? null : date(gig)),
      'venue': 'Church',
      'items': items ?? <Object?>[],
      ...extra,
    });
    r.expectStatus(200);
    return r.json['id'] as String;
  }

  Future<Map<String, dynamic>> orgSets(Client user) async {
    final r = await user.send('GET', path);
    r.expectStatus(200);
    return r.json;
  }

  Future<List<String>> setNames(Client user) async => [
    for (final s in (await orgSets(user))['sets'] as List)
      (s as Map)['name'] as String,
  ];

  setUpAll(() async {
    f = await BandFixture.create(pb);
    other = await createBand('Other');
    song = (await f.createSong(f.admin))['id'] as String;
    final substitute = await pb.signUp('Substitute');
    await BandFixture.addOrgMember(pb, f.orgId, substitute);
    (await f.admin.post('arrangements', {
      'id': uuid(),
      'band': other,
      'song': song,
      'transpose': 2,
      'sequence': 'V C',
      'tempo': 96,
    })).expectStatus(200);
    sets = {
      'Past': await createSet(
        other,
        'Past',
        gig: lastMonth,
        items: [
          {
            'id': 'i1',
            'type': 'song',
            'song': song,
            'transpose': -1,
            'sequence': 'V V C',
            'note': 'Start a cappella',
            'played': {'key': 'D', 'tempo': 96, 'sequence': 'V V C'},
            'future_field': 'x',
          },
          {
            'id': 'i2',
            'type': 'text',
            'icon': 'prayer',
            'note': 'Prayer',
            'details': 'Only for the band',
          },
        ],
        extra: {
          'lineup': [substitute.id],
          'lineup_custom': true,
        },
      ),
      'Upcoming': await createSet(other, 'Upcoming', gig: nextMonth),
      'Inside': await createSet(other, 'Inside', gig: justInside),
      'Outside': await createSet(other, 'Outside', gig: justOutside),
      'Draft': await createSet(other, 'Draft'),
      // First date outside the window, a further one inside (ADR-0088).
      'Series': await createSet(
        other,
        'Series',
        gig: justOutside,
        extra: {
          'extra_dates': [date(lastMonth)],
        },
      ),
      'Deleted': await createSet(other, 'Deleted', gig: nextMonth),
    };
    (await f.admin.patch('setlists', sets['Deleted']!, {
      'deleted': true,
    })).expectStatus(200);
    // A set of the own band and one of a deleted band of the organization.
    await createSet(f.id, 'Own', gig: nextMonth);
    final gone = await createBand('Gone');
    await createSet(gone, 'Of a deleted band', gig: nextMonth);
    (await f.admin.delete('bands', gone)).expectStatus(204);
    // A set of another organization.
    final g = await BandFixture.create(pb);
    (await g.admin.post('setlists', {
      'id': uuid(),
      'band': g.id,
      'name': 'Foreign',
      'gig_date': date(nextMonth),
      'items': <Object?>[],
    })).expectStatus(200);
  });

  test('band leaders and set planners see the other bands\' sets of the past '
      '12 months and the upcoming ones, newest first', () async {
    for (final user in [await f.addLeader(), await f.addPlanner()]) {
      expect(await setNames(user), ['Upcoming', 'Past', 'Inside', 'Series']);
      final result = await orgSets(user);
      expect(result['bands'], [
        {'id': other, 'name': 'Other', 'organization': f.orgId},
      ]);
    }
  });

  test('only allowlisted fields leave the server: no notes of song items, '
      'no lineup, no origin, no unknown fields', () async {
    final planner = await f.addPlanner();
    final result = await orgSets(planner);
    final past = (result['sets'] as List)
        .cast<Map<String, dynamic>>()
        .singleWhere((s) => s['name'] == 'Past');
    expect(past.keys.toSet(), {
      'id',
      'band',
      'name',
      'gig_date',
      'extra_dates',
      'venue',
      'items',
    });
    expect(past['id'], sets['Past']);
    expect(past['band'], other);
    expect(past['venue'], 'Church');
    expect(past['items'], [
      {
        'id': 'i1',
        'type': 'song',
        'song': song,
        'transpose': -1,
        'sequence': 'V V C',
        'played': {'key': 'D', 'tempo': 96, 'sequence': 'V V C'},
      },
      // A marker keeps its text (ADR-0047), without its notes (ADR-0087).
      {'id': 'i2', 'type': 'text', 'icon': 'prayer', 'note': 'Prayer'},
    ]);
    expect(result['arrangements'], [
      {
        'id': isA<String>(),
        'band': other,
        'song': song,
        'transpose': 2,
        'sequence': 'V C',
        'tempo': 96,
      },
    ]);
  });

  test('band members, librarians, substitutes, organization admins and '
      'people of another organization get nothing', () async {
    final librarian = await pb.signUp('Librarian');
    await BandFixture.addOrgMember(pb, f.orgId, librarian, role: 'librarian');
    final g = await BandFixture.create(pb);
    final substitute = await pb.signUp('Substitute');
    await BandFixture.addOrgMember(pb, f.orgId, substitute);
    for (final user in [
      f.member,
      librarian,
      substitute,
      f.admin, // sees every set through the records API already
      f.outsider,
      g.admin,
    ]) {
      final result = await orgSets(user);
      expect(result['sets'], isEmpty, reason: user.id);
      expect(result['bands'], isEmpty);
      expect(result['arrangements'], isEmpty);
    }
    (await pb.guest.send('GET', path)).expectStatus(401);
  });

  test('a person who is also a member of the other band gets its sets '
      'through the records API, not through this route', () async {
    final planner = await f.addPlanner();
    await BandFixture.addMember(pb, other, planner);
    expect(await setNames(planner), isEmpty);
  });

  test('losing the last leader or planner role ends the access', () async {
    final planner = await f.addPlanner();
    expect(await setNames(planner), isNotEmpty);
    final membership = await f.membershipOf(planner);
    (await pb.superuser.patch('memberships', membership['id'] as String, {
      'role': 'member',
    })).expectStatus(200);
    expect(await setNames(planner), isEmpty);

    final leader = await f.addLeader();
    expect(await setNames(leader), isNotEmpty);
    final m = await pb.superuser.list(
      'org_memberships',
      filter: 'organization = "${f.orgId}" && user = "${leader.id}"',
    );
    (await pb.superuser.patch('org_memberships', m.single['id'] as String, {
      'deleted': true,
    })).expectStatus(200);
    expect(await setNames(leader), isEmpty);
  });
}
