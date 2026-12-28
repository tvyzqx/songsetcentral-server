// Singing along without the app and without an account
// (pb_hooks/lib/guest_sets.js, docs/PARTY-MODUS.md): who may release a set,
// what guests see, that the display follows the leader, and that every end
// counts at once, also on pages that are open.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

const _route = '/api/ssc/guest-sets';

String? _code(Response r, String field) =>
    ((r.json['data'] as Map?)?[field] as Map?)?['code'] as String?;

/// What an open page hears.
class _Page {
  final news = <Map<String, dynamic>>[];
  late final HttpClient _http;

  static Future<_Page> open(PocketBase pb, String topic) async {
    final page = _Page().._http = HttpClient();
    final response = await (await page._http.getUrl(
      pb.baseUrl.resolve('/api/realtime'),
    )).close();
    final client = Completer<String>();
    var event = '';
    response.transform(utf8.decoder).transform(const LineSplitter()).listen((
      line,
    ) {
      if (line.startsWith('event:')) event = line.substring(6).trim();
      if (!line.startsWith('data:')) return;
      final data = jsonDecode(line.substring(5)) as Map<String, dynamic>;
      if (event == 'PB_CONNECT') client.complete(data['clientId'] as String);
      if (event == topic) page.news.add(data);
    }, onError: (_) {});
    (await pb.guest.send(
      'POST',
      '/api/realtime',
      body: {
        'clientId': await client.future,
        'subscriptions': [topic],
      },
    )).expectStatus(204);
    return page;
  }

  Future<Map<String, dynamic>> next(String key) async {
    for (var i = 0; i < 60; i++) {
      final at = news.indexWhere((n) => n.containsKey(key));
      if (at >= 0) {
        final found = news[at];
        news.removeRange(0, at + 1);
        return found;
      }
      await Future<void>.delayed(const Duration(milliseconds: 50));
    }
    fail('nothing about $key: $news');
  }

  void close() => _http.close(force: true);
}

void main() {
  late PocketBase pb;
  late BandFixture f;
  late List<Map<String, dynamic>> songs;
  late Map<String, dynamic> set;

  Future<Map<String, dynamic>> mode(String value) async {
    final r = await pb.superuser.send(
      'POST',
      '/api/ssc/operator/guest-sets',
      body: {'mode': value},
    );
    r.expectStatus(200);
    return r.json;
  }

  Map<String, dynamic> text(String item, String title) => {
    'item': item,
    'title': title,
    'artist': 'Trad.',
    'sections': [
      {
        'kind': 'verse',
        'label': 'Strophe 1',
        'lines': [
          [
            ['C', 'Hello '],
            ['G', title],
          ],
        ],
      },
    ],
  };

  Map<String, dynamic> body([Map<String, dynamic> more = const {}]) => {
    'band': f.id,
    'set': set['id'],
    'songs': [text('i1', 'Eins'), text('i2', 'Zwei')],
    ...more,
  };

  Future<Response> release(Client who, [Map<String, dynamic> more = const {}]) =>
      who.send('POST', _route, body: body(more));

  Future<(Map<String, dynamic>, String)> released([
    Client? who,
    Map<String, dynamic> more = const {},
  ]) async {
    final r = await release(who ?? f.admin, more);
    r.expectStatus(200);
    final [_, token] = (r.json['url'] as String).split('/setlist#');
    return (r.json, token);
  }

  Future<Response> look(String token, [String v = '']) => pb.guest.send(
    'GET',
    '/api/ssc/guest-set${v.isEmpty ? '' : '?v=$v'}',
    headers: {'x-ssc-guest': token},
  );

  Future<List<Object?>> titles(String token) async {
    final r = await look(token);
    r.expectStatus(200);
    return [for (final s in r.json['songs'] as List) (s as Map)['title']];
  }

  setUp(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    songs = [];
    for (final title in ['Eins', 'Zwei', 'Drei']) {
      final r = await f.admin.post('songs', {
        'id': uuid(),
        'organization': f.orgId,
        'title': title,
        'share_groups': [f.id],
      });
      r.expectStatus(200);
      songs.add(r.json);
    }
    final r = await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Sommerfest',
      'items': [
        for (final (i, s) in songs.indexed)
          {'id': 'i${i + 1}', 'type': 'song', 'song': s['id']},
        {'id': 'p1', 'type': 'text', 'label': 'Pause', 'icon': 'pause'},
      ],
    });
    r.expectStatus(200);
    set = r.json;
  });
  tearDown(() => pb.stop());

  test('off at first; who may release, and what makes no sense', () async {
    final config = await pb.guest.send('GET', '/api/ssc/config');
    expect(config.json['guestSets'], 'off');
    final off = await release(f.admin);
    expect(off.status, 403);
    expect(_code(off, 'guest_sets'), 'guests_not_allowed');

    await mode('on');
    final planner = await f.addPlanner(), leader = await f.addLeader();
    for (final who in <Client>[f.member, f.outsider]) {
      expect((await release(who)).status, 404);
      expect((await who.send('GET', '$_route/${f.id}')).status, 404);
    }
    expect((await release(pb.guest)).status, 401);
    expect(await pb.superuser.list('guest_sets'), isEmpty);
    for (final who in [planner, leader, f.admin]) {
      final (r, token) = await released(who);
      expect(r['mine'], isTrue);
      expect(await titles(token), ['Eins', 'Zwei']);
    }
    expect(await pb.superuser.list('guest_sets'), hasLength(1));

    final other = await f.outsider.post('bands', {'name': 'Other'});
    for (final (more, field, code) in [
      ({'hours': 0}, 'hours', 'invalid_hours'),
      ({'hours': 25}, 'hours', 'invalid_hours'),
      ({'songs': <Object>[]}, 'songs', 'validation_required'),
      ({'songs': [text('p1', 'Pause')]}, 'songs', 'unknown_song'),
      ({'songs': [text('i9', 'Fremd')]}, 'songs', 'unknown_song'),
      ({'songs': [text('i1', 'A'), text('i1', 'B')]}, 'songs', 'unknown_song'),
      ({'set': uuid()}, 'set', 'unknown_set'),
    ]) {
      final r = await release(f.admin, more);
      expect(r.status, 400, reason: '$more');
      expect(_code(r, field), code);
    }
    // A set of another group, and another group with this set.
    expect((await release(f.admin, {'band': other.json['id']})).status, 404);
    expect(
      _code(await release(f.outsider, {'band': other.json['id']}), 'set'),
      'unknown_set',
    );
    for (final who in <Client>[pb.guest, f.admin]) {
      expect(
        (await who.send(
          'POST',
          '/api/ssc/operator/guest-sets',
          body: {'mode': 'on'},
        )).status,
        anyOf(401, 403),
      );
    }
    expect(
      (await pb.superuser.send(
        'POST',
        '/api/ssc/operator/guest-sets',
        body: {'mode': 'vielleicht'},
      )).status,
      400,
    );
  });

  test('guests see the released songs and nothing else', () async {
    await mode('on');
    final (r, token) = await released();
    final seen = await look(token);
    seen.expectStatus(200);
    expect(seen.raw.headers['cache-control'], 'private, no-store');
    expect(seen.raw.headers['x-robots-tag'], 'noindex');
    expect(seen.json['name'], 'Sommerfest');
    expect(seen.json['now'], isNull);
    expect(seen.json['seconds'], inInclusiveRange(6 * 3600 - 30, 6 * 3600));
    // Neither the third song nor any chord nor an id of a song or a person.
    for (final hidden in [
      'Drei', '"C"', '"G"', songs[0]['id'], f.admin.id, f.id, set['id'], //
    ]) {
      expect(seen.raw.body, isNot(contains(hidden)));
    }
    final stored = (await pb.superuser.view(
      'guest_sets',
      r['id'] as String,
    )).raw.body;
    expect(stored, isNot(contains(token)));
    // The same state again: without the texts.
    final again = await look(token, seen.json['version'] as String);
    expect(again.json['songs'], isNull);
    expect(again.json['version'], seen.json['version']);

    for (final wrong in ['', 'x', 'a' * 40, '${token}a']) {
      expect((await look(wrong)).status, 404);
    }
    // The secret opens nothing else.
    expect(
      (await pb.guest.send(
        'GET',
        '/api/collections/songs/records/${songs[0]['id']}',
        headers: {'x-ssc-guest': token},
      )).status,
      404,
    );
    final page = await pb.guest.send('GET', '/setlist');
    page.expectStatus(200);
    expect(page.raw.body, contains('noindex'));
    expect(page.raw.headers['cache-control'], 'no-store');
    for (final file in ['setlist.js', 'setlist.css', 'common.js']) {
      expect((await pb.guest.send('GET', '/pages/$file')).status, 200);
    }
  });

  test('chords only when released; other songs and hours later', () async {
    await mode('on');
    final (r, token) = await released(f.admin, {'chords': true});
    expect((await look(token)).raw.body, contains('["G","Eins"]'));
    final path = '$_route/${r['id']}';
    final planner = await f.addPlanner();
    for (final who in <Client>[f.member, f.outsider, planner]) {
      expect(
        (await who.send('PATCH', path, body: {'hours': 24})).status,
        404,
      );
    }
    final page = await _Page.open(pb, (await look(token)).json['topic'] as String);
    addTearDown(page.close);
    (await f.admin.send(
      'PATCH',
      path,
      body: {
        'chords': false,
        'hours': 12,
        'songs': [text('i3', 'Drei')],
      },
    )).expectStatus(200);
    await page.next('changed');
    final now = await look(token);
    expect(now.raw.body, isNot(contains('"G"')));
    expect(await titles(token), ['Drei']);
    expect(now.json['seconds'], greaterThan(11 * 3600));
    // Turning them off alone takes them out of what is stored.
    (await f.admin.send(
      'PATCH',
      path,
      body: {
        'chords': true,
        'songs': [text('i1', 'Eins')],
      },
    )).expectStatus(200);
    (await f.admin.send('PATCH', path, body: {'chords': false})).expectStatus(200);
    expect((await look(token)).raw.body, isNot(contains('"G"')));
  });

  test('the display follows whoever released it', () async {
    await mode('on');
    final planner = await f.addPlanner();
    final (_, token) = await released(planner);
    final topic = (await look(token)).json['topic'] as String;
    final page = await _Page.open(pb, topic);
    addTearDown(page.close);

    final session = await planner.post('stage_sessions', {
      'id': uuid(), 'band': f.id, 'song': songs[1]['id'], 'set': set['id'],
      'item': 'i2', 'place': {'k': 'sheet', 'f': 0.25}, 'active': true, 'step': 1, //
    });
    session.expectStatus(200);
    final wanted = {'item': 'i2', 'part': 0.25, 'active': true, 'step': 1};
    expect((await page.next('now'))['now'], wanted);
    expect((await look(token)).json['now'], wanted);

    Future<void> go(User who, Map<String, dynamic> to) async =>
        (await who.patch('stage_sessions', session.json['id'] as String, to))
            .expectStatus(200);
    // A song that is not shown: guests only learn that there is one.
    await go(planner, {'item': 'i3', 'song': songs[2]['id'], 'step': 2});
    expect(((await page.next('now'))['now'] as Map)['item'], '');
    expect(((await look(token)).json['now'] as Map)['item'], '');
    // Another set, or somebody else who leads the group, moves nothing.
    await go(planner, {'set': uuid(), 'item': 'i1', 'step': 3});
    expect((await look(token)).json['now'], isNull);
    await go(f.admin, {'set': set['id'], 'item': 'i1', 'step': 4});
    expect((await look(token)).json['now'], isNull);
    await go(planner, {'item': 'i1', 'step': 5});
    expect(((await page.next('now'))['now'] as Map)['item'], 'i1');
  });

  test('every end counts at once, also on an open page', () async {
    await mode('on');
    final planner = await f.addPlanner();

    Future<void> ends(
      String what,
      Future<void> Function(Map<String, dynamic> r) act, {
      Client? by,
    }) async {
      final (r, token) = await released(by);
      final page = await _Page.open(
        pb,
        (await look(token)).json['topic'] as String,
      );
      await act(r);
      await page.next('ended');
      expect((await look(token)).status, 404, reason: what);
      expect(await pb.superuser.list('guest_sets', filter: 'id = "${r['id']}"'), isEmpty,
          reason: what);
      page.close();
    }

    for (final who in <Client>[f.member, f.outsider, pb.guest]) {
      final (r, token) = await released();
      expect(
        (await who.send('DELETE', '$_route/${r['id']}')).status,
        anyOf(401, 404),
      );
      expect((await look(token)).status, 200);
    }
    // Another planner than the one who released it.
    await ends('by hand', (r) async {
      (await planner.send('DELETE', '$_route/${r['id']}')).expectStatus(200);
    });
    await ends('a new release', (_) async => released());
    await ends('the switch', (_) async {
      expect((await mode('off'))['ended'], 1);
    });
    await mode('on');
    await ends('the time', (r) async {
      (await pb.superuser.patch('guest_sets', r['id'] as String, {
        'until': '2020-01-01 00:00:00.000Z',
      })).expectStatus(200);
      (await pb.superuser.send(
        'POST',
        '/api/crons/ssc_guest_sets',
      )).expectStatus(204);
    });
    await ends('the right to plan', (_) async {
      final m = await f.membershipOf(planner);
      (await f.admin.patch('memberships', m['id'] as String, {
        'role': 'member',
      })).expectStatus(200);
    }, by: planner);
    await ends('the set', (_) async {
      (await f.admin.patchSet(set['id'], {'deleted': true})).expectStatus(200);
    });
    (await f.admin.patchSet(set['id'], {'deleted': false})).expectStatus(200);
    await ends('the group', (_) async {
      (await f.admin.delete('bands', f.id)).expectStatus(204);
    });
  });

  test('time that is over counts before the server cleans up', () async {
    await mode('on');
    final (r, token) = await released();
    (await pb.superuser.patch('guest_sets', r['id'] as String, {
      'until': '2020-01-01 00:00:00.000Z',
    })).expectStatus(200);
    expect((await look(token)).status, 404);
    expect(
      (await f.admin.send('GET', '$_route/${f.id}')).json['release'],
      isNull,
    );
  });

  test('a silent line gets a word every minute', () async {
    await mode('on');
    final (_, token) = await released();
    final page = await _Page.open(pb, (await look(token)).json['topic'] as String);
    addTearDown(page.close);
    (await pb.superuser.send(
      'POST',
      '/api/crons/ssc_guest_sets',
    )).expectStatus(204);
    await page.next('alive');
    expect((await look(token)).status, 200);
  });

  test('a song the group loses disappears', () async {
    await mode('on');
    final (_, token) = await released();
    final page = await _Page.open(pb, (await look(token)).json['topic'] as String);
    addTearDown(page.close);
    final share = (await pb.superuser.list(
      'song_shares',
      filter: 'song = "${songs[0]['id']}"',
    )).single;
    (await f.admin.patch('song_shares', share['id'] as String, {
      'deleted': true,
    })).expectStatus(200);
    await page.next('changed');
    expect(await titles(token), ['Zwei']);
    // Taken out of the set.
    (await f.admin.patchSet(set['id'], {
      'items': [
        {'id': 'i3', 'type': 'song', 'song': songs[2]['id']},
      ],
    })).expectStatus(200);
    await page.next('changed');
    expect(await titles(token), isEmpty);
  });

  test('organizations decide, also for the private library', () async {
    Future<void> allow(bool on) async => (await f.admin.patch(
      'organizations',
      f.orgId,
      {'guest_sets': on},
    )).expectStatus(200);
    await mode('organizations');
    expect((await release(f.admin)).status, 403);
    expect(
      (await f.member.patch('organizations', f.orgId, {
        'guest_sets': true,
      })).status,
      404,
    );
    final before = await f.admin.send('GET', '$_route/${f.id}');
    expect(before.json, {'mode': 'organizations', 'allowed': false, 'release': null});
    await allow(true);
    final (r, token) = await released();
    final state = await f.admin.send('GET', '$_route/${f.id}');
    expect(state.json['allowed'], isTrue);
    expect(state.json['release'], {
      'id': r['id'], 'set': set['id'], 'until': r['until'], 'chords': false,
      'mine': true, 'items': ['i1', 'i2'], //
    });

    // A private library: one of the person's organizations is enough.
    (await pb.superuser.send(
      'POST',
      '/api/ssc/operator/private-libraries',
      body: {'mode': 'on'},
    )).expectStatus(200);
    Future<(String, String)> library(User who) async {
      final own = await who.send('POST', '/api/ssc/private-library');
      final song = await who.post('songs', {
        'id': uuid(),
        'organization': own.json['organization'],
        'title': 'Meins',
        'share_groups': [own.json['band']],
      });
      song.expectStatus(200);
      final mine = await who.post('setlists', {
        'id': uuid(),
        'band': own.json['band'],
        'name': 'Zuhause',
        'items': [
          {'id': 'x', 'type': 'song', 'song': song.json['id']},
        ],
      });
      mine.expectStatus(200);
      return (own.json['band'] as String, mine.json['id'] as String);
    }

    Future<Response> own(User who, (String, String) place) => who.send(
      'POST',
      _route,
      body: {
        'band': place.$1,
        'set': place.$2,
        'songs': [text('x', 'Meins')],
      },
    );
    final home = await library(f.member);
    final mine = await own(f.member, home);
    mine.expectStatus(200);
    expect((await own(f.outsider, await library(f.outsider))).status, 403);
    expect((await own(f.admin, home)).status, 404);

    await allow(false);
    final own1 = (mine.json['url'] as String).split('#').last;
    expect((await look(token)).status, 404);
    expect((await look(own1)).status, 404);
    expect(await pb.superuser.list('guest_sets'), isEmpty);
  });

  test('a hundred guests behind one address, with the usual limits', () async {
    final limited = await PocketBase.start(rateLimits: true);
    addTearDown(limited.stop);
    // All open the page, and all again when the Wi-Fi was gone: more than the
    // 300 requests in ten seconds that strangers have elsewhere.
    final answers = await Future.wait([
      for (var i = 0; i < 200; i++) ...[
        limited.guest.send(
          'GET',
          '/api/ssc/guest-set',
          headers: {'x-ssc-guest': 'a' * 40},
        ),
        limited.guest.send(
          'POST',
          '/api/realtime',
          body: {'clientId': 'x', 'subscriptions': <String>[]},
        ),
      ],
    ]);
    expect({for (final a in answers) a.status}, {404});
  });

  test('the setup asks for the switch', () async {
    final page = await File('pb_hooks/setup/index.html').readAsString();
    expect(page, contains('name="guest_sets"'));
  });
}
