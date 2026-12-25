import 'package:test/test.dart';

import 'support/fixtures.dart';

import 'package:songsetcentral_server/pocketbase_harness.dart';

void main() {
  late PocketBase pb;

  setUpAll(() async => pb = await PocketBase.start());
  tearDownAll(() => pb.stop());

  test('admins manage sets with their items as one record', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    final items = [
      {'id': uuid(), 'type': 'song', 'song': song['id'], 'transpose': 2},
      {'id': uuid(), 'type': 'pause', 'note': 'Break'},
    ];
    final created = await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Summer gig',
      'gig_date': '2027-06-21 20:00:00.000Z',
      'venue': 'Bern',
      'items': items,
    });
    created.expectStatus(200);
    expect(created.json['items'], items);

    final reordered = await f.admin.patchSet(created.json['id'], {
      'items': items.reversed.toList(),
    });
    reordered.expectStatus(200);
    final seen = await f.member.view('setlists', created.json['id']);
    expect(seen.json['items'], items.reversed.toList());
  });

  test('the origin of an imported set is stored and kept on updates '
      'without it (#707)', () async {
    final f = await BandFixture.create(pb);
    final origin = uuid();
    final created = await f.admin.post('setlists', {
      'band': f.id,
      'name': 'Imported',
      'origin': origin,
    });
    created.expectStatus(200);
    expect(created.json['origin'], origin);
    // Apps before the field send updates without it.
    final renamed = await f.admin.patchSet(created.json['id'], {
      'name': 'Renamed',
    });
    renamed.expectStatus(200);
    expect(renamed.json['origin'], origin);
    final seen = await f.member.view('setlists', created.json['id']);
    expect(seen.json['origin'], origin);
  });

  group('several dates (ADR-0088, #1840)', () {
    test('further dates are stored as PocketBase dates and kept by updates '
        'without them', () async {
      final f = await BandFixture.create(pb);
      final created = await f.admin.post('setlists', {
        'band': f.id,
        'name': 'Services',
        'gig_date': '2026-12-20 08:30:00.000Z',
        'extra_dates': ['2026-12-20T10:00:00Z'],
      });
      created.expectStatus(200);
      final id = created.json['id'] as String;
      expect(created.json['extra_dates'], ['2026-12-20 10:00:00.000Z']);
      // Apps before the field send updates without it.
      (await f.admin.patchSet(id, {'name': 'Renamed'})).expectStatus(200);
      final seen = await f.member.view('setlists', id);
      expect(seen.json['extra_dates'], ['2026-12-20 10:00:00.000Z']);
    });

    test('a set without a gig date has no further dates', () async {
      final f = await BandFixture.create(pb);
      final created = await f.admin.post('setlists', {
        'band': f.id,
        'name': 'Undated',
        'extra_dates': ['2026-12-20 10:00:00.000Z'],
      });
      created.expectStatus(200);
      expect(created.json['extra_dates'], <Object?>[]);
      final id = created.json['id'] as String;
      (await f.admin.patchSet(id, {
        'gig_date': '2026-12-20 08:30:00.000Z',
        'extra_dates': ['2026-12-20 10:00:00.000Z'],
      })).expectStatus(200);
      final cleared = await f.admin.patchSet(id, {'gig_date': ''});
      cleared.expectStatus(200);
      expect(cleared.json['extra_dates'], <Object?>[]);
    });

    test('invalid further dates are refused and change nothing', () async {
      final f = await BandFixture.create(pb);
      final created = await f.admin.post('setlists', {
        'band': f.id,
        'name': 'Services',
        'gig_date': '2026-12-20 08:30:00.000Z',
        'extra_dates': ['2026-12-20 10:00:00.000Z'],
      });
      created.expectStatus(200);
      final id = created.json['id'] as String;
      for (final bad in <Object>[
        'not a list',
        ['someday'],
        [42],
        [
          for (var i = 0; i < 21; i++)
            '2027-01-${(i % 28 + 1).toString().padLeft(2, '0')} 10:00:00.000Z',
        ],
      ]) {
        final r = await f.admin.patchSet(id, {'extra_dates': bad});
        expect(r.status, 400, reason: '$bad');
      }
      final seen = await f.admin.view('setlists', id);
      expect(seen.json['extra_dates'], ['2026-12-20 10:00:00.000Z']);
    });

    test(
      'band members who may not edit sets cannot change the dates',
      () async {
        final f = await BandFixture.create(pb);
        final created = await f.admin.post('setlists', {
          'band': f.id,
          'name': 'Services',
          'gig_date': '2026-12-20 08:30:00.000Z',
        });
        created.expectStatus(200);
        final id = created.json['id'] as String;
        final r = await f.member.patchSet(id, {
          'extra_dates': ['2026-12-20 10:00:00.000Z'],
        });
        expect(r.status, anyOf(400, 403, 404));
        final seen = await f.admin.view('setlists', id);
        expect(seen.json['extra_dates'], <Object?>[]);
      },
    );
  });

  test('members only read sets', () async {
    final f = await BandFixture.create(pb, memberIsLibrarian: true);
    final byMember = await f.member.post('setlists', {
      'band': f.id,
      'name': 'Mine',
    });
    expect(byMember.status, 400);
    final set = await f.admin.post('setlists', {'band': f.id, 'name': 'Gig'});
    expect((await f.member.view('setlists', set.json['id'])).status, 200);
    final edit = await f.member.patchSet(set.json['id'], {'name': 'Renamed'});
    expect(edit.status, 404);
    final delete = await f.member.patchSet(set.json['id'], {'deleted': true});
    expect(delete.status, 404);
  });

  test('set planners manage sets, not the band (ADR-0023)', () async {
    final f = await BandFixture.create(pb);
    final planner = await f.addPlanner();
    final set = await planner.post('setlists', {'band': f.id, 'name': 'Gig'});
    set.expectStatus(200);
    (await planner.patchSet(set.json['id'] as String, {
      'name': 'Big gig',
    })).expectStatus(200);
    (await planner.patchSet(set.json['id'] as String, {
      'deleted': true,
    })).expectStatus(200);
    expect((await planner.patch('bands', f.id, {'name': 'Mine'})).status, 404);
    final membership = await f.membershipOf(f.member);
    final promote = await planner.patch(
      'memberships',
      membership['id'] as String,
      {'role': 'admin'},
    );
    expect(promote.status, 404);
  });

  test('leaders who are no organization admin manage sets', () async {
    final f = await BandFixture.create(pb);
    final leader = await f.addLeader();
    (await leader.post('setlists', {
      'band': f.id,
      'name': 'Gig',
    })).expectStatus(200);
  });

  test('outsiders neither see nor create sets', () async {
    final f = await BandFixture.create(pb);
    final set = await f.admin.post('setlists', {'band': f.id, 'name': 'Gig'});
    expect((await f.outsider.view('setlists', set.json['id'])).status, 404);
    final r = await f.outsider.post('setlists', {'band': f.id, 'name': 'X'});
    expect(r.status, 400);
  });

  test('who may change a set archives it for the group, nobody else', () async {
    final f = await BandFixture.create(pb);
    final planner = await f.addPlanner();
    final set = await f.admin.post('setlists', {'band': f.id, 'name': 'Gig'});
    set.expectStatus(200);
    expect(set.json['archived'], isFalse);
    final id = set.json['id'] as String;
    Future<Object?> archived() async =>
        (await pb.superuser.view('setlists', id)).json['archived'];

    for (final user in [f.member, f.outsider, pb.guest]) {
      final r = await user.patch('setlists', id, {
        'archived': true,
        'revision': set.json['revision'],
      });
      expect(r.status, anyOf(400, 401, 403, 404));
      expect(await archived(), isFalse);
    }
    (await planner.patchSet(id, {'archived': true})).expectStatus(200);
    // Only out of the lists: the group still reads it and may change it.
    expect((await f.member.view('setlists', id)).json['archived'], isTrue);
    expect((await f.outsider.view('setlists', id)).status, 404);
    for (final user in [f.member, f.outsider, pb.guest]) {
      final r = await user.patch('setlists', id, {
        'archived': false,
        'revision': set.json['revision'],
      });
      expect(r.status, anyOf(400, 401, 403, 404));
      expect(await archived(), isTrue);
    }
    (await f.admin.patchSet(id, {'archived': false})).expectStatus(200);
    expect(await archived(), isFalse);
  });

  test('an app that does not know the archive leaves it as it is', () async {
    final f = await BandFixture.create(pb);
    final set = await f.admin.post('setlists', {
      'band': f.id,
      'name': 'Gig',
      'archived': true,
    });
    set.expectStatus(200);
    final r = await f.admin.patchSet(set.json['id'], {'name': 'Big gig'});
    r.expectStatus(200);
    expect(r.json['archived'], isTrue);
  });

  test('sets cannot be moved to another band', () async {
    final f = await BandFixture.create(pb);
    final other = await BandFixture.create(pb);
    await BandFixture.addMember(pb, other.id, f.admin, role: 'admin');
    final set = await f.admin.post('setlists', {'band': f.id, 'name': 'Gig'});
    final r = await f.admin.patchSet(set.json['id'], {'band': other.id});
    expect(r.status, isNot(200));
  });

  group('set markers (ADR-0047)', () {
    test('an older app saving a set keeps the icons of its markers', () async {
      final f = await BandFixture.create(pb);
      final encore = {
        'id': uuid(),
        'type': 'text',
        'note': 'Zugabe',
        'icon': 'encore',
      };
      final light = {'id': uuid(), 'type': 'text', 'icon': 'light'};
      final set = await f.admin.post('setlists', {
        'band': f.id,
        'name': 'Gig',
        'items': [encore, light],
      });
      set.expectStatus(200);

      // An older app sends the markers without `icon`; a newer one sends a
      // changed icon, and a new marker of an older app has none.
      final added = {'id': uuid(), 'type': 'pause'};
      final saved = await f.admin.patchSet(set.json['id'], {
        'items': [
          {'id': encore['id'], 'type': 'text', 'note': 'Zugabe!'},
          {...light, 'icon': 'effects'},
          added,
        ],
      });
      saved.expectStatus(200);
      final items =
          (await f.member.view('setlists', set.json['id'])).json['items']
              as List;
      expect(items[0], {
        'id': encore['id'],
        'type': 'text',
        'note': 'Zugabe!',
        'icon': 'encore',
      });
      expect((items[1] as Map)['icon'], 'effects');
      expect((items[2] as Map).containsKey('icon'), isFalse);
    });

    test('an older app saving a set keeps the notes of its markers, a newer '
        'one changes and clears them (ADR-0087)', () async {
      final f = await BandFixture.create(pb);
      Map<String, dynamic> marker(String details) => {
        'id': uuid(),
        'type': 'text',
        'icon': 'announcement',
        'details': details,
      };
      final kept = marker('Psalm 23\n\nThe Lord is my shepherd');
      final changed = marker('Old');
      final cleared = marker('Gone');
      final set = await f.admin.post('setlists', {
        'band': f.id,
        'name': 'Service',
        'items': [kept, changed, cleared],
      });
      set.expectStatus(200);

      final saved = await f.admin.patchSet(set.json['id'], {
        'items': [
          {...kept}..remove('details'),
          {...changed, 'details': 'New'},
          {...cleared, 'details': ''},
        ],
      });
      saved.expectStatus(200);
      final items =
          (await f.member.view('setlists', set.json['id'])).json['items']
              as List;
      expect(
        [for (final i in items) (i as Map)['details']],
        [kept['details'], 'New', ''],
      );
    });
  });

  group('song play history (ADR-0046)', () {
    test('an older app saving a set keeps how its songs were played', () async {
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin);
      final played = {'key': 'D', 'tempo': 96};
      final frozen = {
        'id': uuid(),
        'type': 'song',
        'song': song['id'],
        'played': played,
      };
      final changed = {
        'id': uuid(),
        'type': 'song',
        'song': song['id'],
        'played': {'key': 'E'},
      };
      final set = await f.admin.post('setlists', {
        'band': f.id,
        'name': 'Last week',
        'gig_date': '2026-11-13 00:00:00.000Z',
        'items': [frozen, changed],
      });
      set.expectStatus(200);

      // An app before 0.17.0 sends the items without `played`; a newer one
      // sends a corrected value, and a new item has none.
      final added = {'id': uuid(), 'type': 'song', 'song': song['id']};
      final saved = await f.admin.patchSet(set.json['id'], {
        'name': 'Renamed',
        'items': [
          {'id': frozen['id'], 'type': 'song', 'song': song['id']},
          {
            ...changed,
            'played': {'key': 'F'},
          },
          added,
        ],
      });
      saved.expectStatus(200);
      final items =
          (await f.member.view('setlists', set.json['id'])).json['items']
              as List;
      expect((items[0] as Map)['played'], played);
      expect((items[1] as Map)['played'], {'key': 'F'});
      expect((items[2] as Map).containsKey('played'), isFalse);
    });

    test('members and outsiders still cannot change a set', () async {
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin);
      final item = {
        'id': uuid(),
        'type': 'song',
        'song': song['id'],
        'played': {'key': 'D'},
      };
      final set = await f.admin.post('setlists', {
        'band': f.id,
        'name': 'Gig',
        'items': [item],
      });
      for (final user in [f.member, f.outsider]) {
        final r = await user.patchSet(set.json['id'], {
          'items': [
            {'id': item['id'], 'type': 'song', 'song': song['id']},
            {'id': uuid(), 'type': 'pause'},
          ],
        });
        expect(r.status, anyOf(400, 403, 404));
      }
      final stored = await f.admin.view('setlists', set.json['id']);
      expect(stored.json['items'], [item]);
    });
  });
}
