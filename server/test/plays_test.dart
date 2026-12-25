import 'dart:convert';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// Plays of the songs across the bands of an organization (ADR-0046, #662).
void main() {
  late PocketBase pb;

  setUpAll(() async => pb = await PocketBase.start());
  tearDownAll(() => pb.stop());

  String path(String org) => '/api/ssc/plays/$org';

  Map<String, dynamic> song(String id, {String? key}) => {
    'id': uuid(),
    'type': 'song',
    'song': id,
    if (key != null) 'played': {'key': key, 'tempo': 90},
  };

  test('members of the organization see how every band played its songs, '
      'without the sets', () async {
    final f = await BandFixture.create(pb);
    final a = (await f.createSong(f.admin, title: 'A'))['id'] as String;
    final b = (await f.createSong(f.admin, title: 'B'))['id'] as String;
    final jazz = await f.admin.post('bands', {
      'name': 'Jazz',
      'organization': f.orgId,
    });
    jazz.expectStatus(200);
    final jazzId = jazz.json['id'] as String;
    Future<void> gig(
      String band,
      String name,
      String? date,
      List<Object?> items, {
      bool deleted = false,
    }) async {
      final r = await f.admin.post('setlists', {
        'id': uuid(),
        'band': band,
        'name': name,
        'gig_date': ?date,
        'items': items,
      });
      r.expectStatus(200);
      if (deleted) {
        (await f.admin.patch('setlists', r.json['id'] as String, {
          'deleted': true,
        })).expectStatus(200);
      }
    }

    await gig(f.id, 'Winter ball', '2026-01-10 00:00:00.000Z', [
      song(a, key: 'D'),
      song(a, key: 'D'),
      song(b),
      {'id': uuid(), 'type': 'pause'},
    ]);
    await gig(f.id, 'Spring fair', '2026-03-01 00:00:00.000Z', [
      song(a, key: 'E'),
    ]);
    await gig(f.id, 'Far future', '2099-01-01 00:00:00.000Z', [song(a)]);
    await gig(f.id, 'Undated', null, [song(a)]);
    await gig(f.id, 'Deleted', '2026-02-01 00:00:00.000Z', [
      song(a),
    ], deleted: true);
    await gig(jazzId, 'Jazz night', '2025-05-05 00:00:00.000Z', [song(a)]);

    final r = await f.member.send('GET', path(f.orgId));
    r.expectStatus(200);
    final plays = {
      for (final p in (r.json['plays'] as List).cast<Map<String, dynamic>>())
        '${p['song']}|${p['band']}': p,
    };
    expect(
      plays.keys,
      unorderedEquals(['$a|${f.id}', '$b|${f.id}', '$a|$jazzId']),
    );
    final aBand = plays['$a|${f.id}']!;
    expect(aBand['count'], 2);
    expect(aBand['last'], startsWith('2026-03-01'));
    expect(aBand['key'], 'E');
    // The date of every play, newest first; a song twice in a set is one
    // play, and upcoming, undated and deleted sets are left out (#1802).
    expect(aBand['dates'], [
      startsWith('2026-03-01'),
      startsWith('2026-01-10'),
    ]);
    expect(plays['$a|$jazzId']!['dates'], [startsWith('2025-05-05')]);
    for (final p in plays.values) {
      expect(p.keys, {
        'song',
        'band',
        'bandName',
        'count',
        'last',
        'key',
        'dates',
      });
    }
    expect(aBand['bandName'], 'The Band');
    expect(plays['$b|${f.id}']!['key'], isNull);
    expect(plays['$a|$jazzId']!['count'], 1);
    expect(plays['$a|$jazzId']!['bandName'], 'Jazz');
    // Nothing of the sets themselves.
    final body = jsonEncode(r.json);
    for (final name in ['Winter ball', 'Spring fair', 'Jazz night']) {
      expect(body, isNot(contains(name)));
    }

    // A deleted band takes its plays with it (ADR-0044).
    (await f.admin.delete('bands', jazzId)).expectStatus(204);
    final after = await f.member.send('GET', path(f.orgId));
    expect([
      for (final p in after.json['plays'] as List) (p as Map)['band'],
    ], everyElement(f.id));
  });

  test('every past date of a set with several dates is a play '
      '(ADR-0088, #1840)', () async {
    final f = await BandFixture.create(pb);
    final a = (await f.createSong(f.admin, title: 'A'))['id'] as String;
    (await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Two services',
      'gig_date': '2026-04-05 07:30:00.000Z',
      'extra_dates': ['2026-04-05 09:00:00.000Z', '2099-04-05 09:00:00.000Z'],
      'items': [song(a, key: 'G')],
    })).expectStatus(200);
    (await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Earlier',
      'gig_date': '2026-04-01 00:00:00.000Z',
      'items': [song(a)],
    })).expectStatus(200);

    final r = await f.member.send('GET', path(f.orgId));
    r.expectStatus(200);
    final play = (r.json['plays'] as List).cast<Map<String, dynamic>>().single;
    // Two past services and the earlier set; the date in 2099 is upcoming.
    expect(play['count'], 3);
    expect(play['last'], startsWith('2026-04-05 09:00'));
    expect(play['dates'], [
      startsWith('2026-04-05 09:00'),
      startsWith('2026-04-05 07:30'),
      startsWith('2026-04-01'),
    ]);
    expect(play['key'], 'G');
  });

  test('a date that has started today is sent, one still to come is not; '
      'the app decides when it counts (#1902)', () async {
    final f = await BandFixture.create(pb);
    final a = (await f.createSong(f.admin, title: 'A'))['id'] as String;
    String at(Duration fromNow) => DateTime.now()
        .toUtc()
        .add(fromNow)
        .toIso8601String()
        .replaceFirst('T', ' ');
    final started = at(const Duration(minutes: -30));
    (await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Service',
      'gig_date': started,
      'extra_dates': [at(const Duration(minutes: 30))],
      'items': [song(a)],
    })).expectStatus(200);
    (await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Evening',
      'gig_date': at(const Duration(hours: 1)),
      'items': [song(a)],
    })).expectStatus(200);

    final r = await f.member.send('GET', path(f.orgId));
    r.expectStatus(200);
    final play = (r.json['plays'] as List).cast<Map<String, dynamic>>().single;
    expect(play['count'], 1);
    expect(play['dates'], [startsWith(started.substring(0, 16))]);
  });

  test('people outside the organization get nothing', () async {
    final f = await BandFixture.create(pb);
    final g = await BandFixture.create(pb);
    final a = (await f.createSong(f.admin))['id'] as String;
    (await f.admin.post('setlists', {
      'band': f.id,
      'name': 'Gig',
      'gig_date': '2026-01-10 00:00:00.000Z',
      'items': [song(a, key: 'D')],
    })).expectStatus(200);

    for (final user in [f.outsider, g.admin, g.member]) {
      expect((await user.send('GET', path(f.orgId))).status, 404);
    }
    expect((await pb.guest.send('GET', path(f.orgId))).status, 401);
    expect((await f.member.send('GET', path('does-not-exist'))).status, 404);
  });
}
