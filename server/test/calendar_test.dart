// Dates, rehearsals and polls of a group with the replies of its members:
// every role that must be refused, directly at the API.
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

void main() {
  late PocketBase pb;
  late BandFixture f, other;
  late User planner, leader;

  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    other = await BandFixture.create(pb);
    planner = await f.addPlanner();
    leader = await f.addLeader();
  });
  tearDownAll(() => pb.stop());

  Map<String, dynamic> body(String c, String band) => switch (c) {
        'events' => {
            'id': uuid(),
            'band': band,
            'title': 'Konzert',
            'type': 'gig',
            'starts_at': '2027-05-01 18:00:00.000Z',
          },
        'rehearsals' => {
            'id': uuid(),
            'band': band,
            'title': 'Probe',
            'starts_at': '2027-04-01 18:00:00.000Z',
          },
        _ => {
            'id': uuid(),
            'band': band,
            'title': 'Wann?',
            'options': [
              {'id': 'a', 'startsAt': '2027-04-01T18:00:00Z'},
            ],
          },
      };

  Future<Map<String, dynamic>> make(String c, [BandFixture? of]) async {
    final b = of ?? f;
    final r = await b.admin.post(c, body(c, b.id));
    r.expectStatus(200);
    return r.json;
  }

  Future<Map<String, dynamic>> stored(String c, Object? id) async =>
      (await pb.superuser.view(c, id! as String)).json;

  /// Neither found nor allowed: the answer does not tell which.
  void refused(Response r) => expect(r.status, anyOf(400, 401, 403, 404));

  Future<List<String>> ids(Client u, String c) async => [
        for (final r in await u.list(c)) r['id'] as String,
      ];

  for (final c in ['events', 'rehearsals', 'polls']) {
    group(c, () {
      test('leaders and planners write, members only read', () async {
        for (final u in [f.admin, planner, leader]) {
          final r = await u.post(c, body(c, f.id));
          r.expectStatus(200);
          (await u.patch(c, r.json['id'], {
            'title': 'Neu',
            'revision': r.json['revision'],
          })).expectStatus(200);
        }
        final one = await make(c);
        expect(await ids(f.member, c), contains(one['id']));
        refused(await f.member.post(c, body(c, f.id)));
        refused(await f.member.patch(
            c, one['id'], {'title': 'x', 'revision': one['revision']}));
        refused(await f.member.patch(
            c, one['id'], {'deleted': true, 'revision': one['revision']}));
        expect((await stored(c, one['id']))['title'], one['title']);
      });

      test('outsiders, other groups and guests see and change nothing',
          () async {
        final one = await make(c);
        for (final u in [f.outsider, other.admin, other.member, pb.guest]) {
          expect(await ids(u, c).catchError((_) => <String>[]),
              isNot(contains(one['id'])));
          refused(await u.view(c, one['id']! as String));
          refused(await u.post(c, body(c, f.id)));
          refused(await u.patch(
              c, one['id'], {'title': 'x', 'revision': one['revision']}));
        }
        expect((await stored(c, one['id']))['title'], one['title']);
      });

      test('cannot be moved to another band or deleted for real', () async {
        final one = await make(c);
        refused(await f.admin.patch(
            c, one['id'], {'band': other.id, 'revision': one['revision']}));
        refused(await f.admin.delete(c, one['id']! as String));
        expect((await stored(c, one['id']))['band'], f.id);
      });

      test('different fields are merged, the same one is a conflict',
          () async {
        final one = await make(c);
        final field = c == 'polls' ? 'closed' : 'starts_at';
        final value = c == 'polls' ? true : '2027-06-01 10:00:00.000Z';
        (await f.admin.patch(c, one['id'],
            {'title': 'Eins', 'revision': one['revision']})).expectStatus(200);
        (await planner.patch(c, one['id'],
            {field: value, 'revision': one['revision']})).expectStatus(200);
        final r = await planner.patch(
            c, one['id'], {'title': 'Zwei', 'revision': one['revision']});
        r.expectStatus(409);
        expect(r.field('data.title.code'), 'conflict');
        final now = await stored(c, one['id']);
        expect((now['title'], now[field]), ('Eins', value));
      });

      test('the trash gives back what was deleted, until it is emptied',
          () async {
        final one = await make(c);
        var r = await f.admin.patch(
            c, one['id'], {'deleted': true, 'revision': one['revision']});
        r.expectStatus(200);
        expect(r.json['deleted_at'], isNotEmpty);
        r = await planner.patch(
            c, one['id'], {'deleted': false, 'revision': r.json['revision']});
        r.expectStatus(200);
        expect(r.json['deleted_at'], '');
        r = await f.admin.patch(c, one['id'],
            {'deleted': true, 'purged': true, 'revision': r.json['revision']});
        r.expectStatus(200);
        expect((await stored(c, one['id']))['title'], '–');
        refused(await f.admin.patch(
            c, one['id'], {'deleted': false, 'revision': r.json['revision']}));
      });
    });
  }

  group('replies', () {
    Map<String, dynamic> reply(Client u, String field, Object? id,
            {String? band, String status = 'yes'}) =>
        {
          'id': uuid(),
          'band': band ?? f.id,
          'user': u is User ? u.id : uuid(),
          field: id,
          'status': status,
        };

    test('everyone replies for themselves, and everyone sees it', () async {
      for (final (field, c) in [('event', 'events'), ('rehearsal', 'rehearsals')]) {
        final one = await make(c);
        final r = await f.member.post('event_replies', reply(f.member, field, one['id']));
        r.expectStatus(200);
        (await f.member.patch('event_replies', r.json['id'], {'status': 'no'}))
            .expectStatus(200);
        expect(await ids(f.admin, 'event_replies'), contains(r.json['id']));
        // Not for others, not even as a leader.
        refused(await f.admin.post('event_replies', reply(f.member, field, one['id'])));
        refused(await f.admin.patch('event_replies', r.json['id'], {'status': 'yes'}));
        refused(await f.member.patch('event_replies', r.json['id'], {'user': f.admin.id}));
        // Once.
        refused(await f.member.post('event_replies', reply(f.member, field, one['id'])));
        expect((await stored('event_replies', r.json['id']))['status'], 'no');
      }
    });

    test('replies go with what is purged from the trash', () async {
      for (final (field, c) in [
        ('event', 'events'), ('rehearsal', 'rehearsals'), ('poll', 'polls'),
      ]) {
        final one = await make(c), kept = await make(c);
        final to = c == 'polls' ? 'poll_answers' : 'event_replies';
        final made = [
          for (final target in [one, kept])
            await f.member.post(to, {
              ...reply(f.member, field, target['id']),
              if (c == 'polls') 'answers': {'a': 'yes'},
            }),
        ];
        for (final r in made) {
          r.expectStatus(200);
        }
        (await f.admin.patch(c, one['id'],
            {'deleted': true, 'revision': one['revision']})).expectStatus(200);
        expect(await ids(pb.superuser, to), contains(made[0].json['id']));
        (await f.admin.patch(c, one['id'], {'deleted': true, 'purged': true}))
            .expectStatus(200);
        final left = await ids(pb.superuser, to);
        expect(left, isNot(contains(made[0].json['id'])));
        expect(left, contains(made[1].json['id']));
      }
    });

    test('nobody else replies or reads', () async {
      final one = await make('events');
      final r = await f.member.post('event_replies', reply(f.member, 'event', one['id']));
      for (final u in [f.outsider, other.member, pb.guest]) {
        refused(await u.view('event_replies', r.json['id']));
        refused(await u.post('event_replies', reply(u, 'event', one['id'])));
        // Nor through the own band.
        refused(await u.post(
            'event_replies', reply(u, 'event', one['id'], band: other.id)));
      }
    });

    test('to one date, of this band, that is still there', () async {
      final one = await make('events'), two = await make('rehearsals');
      refused(await f.member.post('event_replies', {
        ...reply(f.member, 'event', one['id']),
        'rehearsal': two['id'],
      }));
      refused(await f.member.post('event_replies',
          reply(f.member, 'event', one['id'])..remove('event')));
      final foreign = await make('events', other);
      refused(await f.member.post(
          'event_replies', reply(f.member, 'event', foreign['id'])));
      (await f.admin.patch('events', one['id'],
          {'deleted': true, 'revision': one['revision']})).expectStatus(200);
      refused(await f.member.post(
          'event_replies', reply(f.member, 'event', one['id'])));
      refused(await f.member.post('event_replies',
          reply(f.member, 'rehearsal', two['id'], status: 'vielleicht')));
    });

    test('after leaving the band nothing can be changed any more', () async {
      final gone = await f.addPlanner();
      final one = await make('events');
      final r = await gone.post('event_replies', reply(gone, 'event', one['id']));
      r.expectStatus(200);
      final m = await f.membershipOf(gone);
      (await f.admin.patch('memberships', m['id'], {'deleted': true}))
          .expectStatus(200);
      refused(await gone.patch('event_replies', r.json['id'], {'status': 'no'}));
      refused(await gone.view('events', one['id']! as String));
    });
  });

  group('polls', () {
    Map<String, dynamic> answer(User u, Object? poll) => {
          'id': uuid(),
          'band': f.id,
          'user': u.id,
          'poll': poll,
          'answers': {'a': 'yes'},
        };

    test('answers are own ones, until the poll is closed', () async {
      final poll = await make('polls');
      final r = await f.member.post('poll_answers', answer(f.member, poll['id']));
      r.expectStatus(200);
      refused(await f.admin.patch(
          'poll_answers', r.json['id'], {'answers': {'a': 'no'}}));
      refused(await f.outsider.post('poll_answers', answer(f.outsider, poll['id'])));
      refused(await pb.guest.view('poll_answers', r.json['id']));
      (await f.admin.patch('polls', poll['id'],
          {'closed': true, 'revision': poll['revision']})).expectStatus(200);
      refused(await f.member.patch(
          'poll_answers', r.json['id'], {'answers': {'a': 'no'}}));
      expect((await stored('poll_answers', r.json['id']))['answers'], {'a': 'yes'});
    });

    test('options and answers have to be such', () async {
      refused(await f.admin.post('polls', {...body('polls', f.id), 'options': 'x'}));
      refused(await f.admin.post('polls', {...body('polls', f.id), 'options': <Object>[]}));
      final poll = await make('polls');
      refused(await f.member.post(
          'poll_answers', {...answer(f.member, poll['id']), 'answers': [1]}));
    });
  });

  test('a set belongs to a date of its own band, and may be a template',
      () async {
    final mine = await make('events'), foreign = await make('events', other);
    Map<String, dynamic> set(Object? event) => {
          'id': uuid(),
          'band': f.id,
          'name': 'Set',
          'items': <Object>[],
          'event': event,
          'template': true,
        };
    final r = await f.admin.post('setlists', set(mine['id']));
    r.expectStatus(200);
    expect((r.json['event'], r.json['template']), (mine['id'], true));
    refused(await f.admin.post('setlists', set(foreign['id'])));
    refused(await f.admin.patch('setlists', r.json['id'],
        {'event': foreign['id'], 'revision': r.json['revision']}));
    // The date goes; the set can still be changed.
    (await f.admin.patch('events', mine['id'],
        {'deleted': true, 'revision': mine['revision']})).expectStatus(200);
    (await f.admin.patch('setlists', r.json['id'],
        {'name': 'Neu', 'revision': r.json['revision']})).expectStatus(200);
  });

  test('deleting an account takes the replies along', () async {
    final gone = await f.addPlanner();
    final one = await make('events');
    final r = await gone.post('event_replies', {
      'id': uuid(),
      'band': f.id,
      'user': gone.id,
      'event': one['id'],
      'status': 'yes',
    });
    r.expectStatus(200);
    (await pb.superuser.delete('users', gone.id)).expectStatus(204);
    expect((await pb.superuser.view('event_replies', r.json['id'])).status, 404);
    expect((await stored('events', one['id']))['title'], 'Konzert');
  });

  test('deleting and restoring the band takes the dates along', () async {
    final b = await BandFixture.create(pb);
    final one = await make('events', b);
    (await b.admin.delete('bands', b.id)).expectStatus(204);
    expect((await stored('events', one['id']))['deleted'], isTrue);
  });
}
