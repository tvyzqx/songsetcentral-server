// Conflict protection of sets (docs/KONZEPT.md, E2 and E9): changes of
// different fields are merged, the same field is never overwritten silently.
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

void main() {
  late PocketBase pb;
  late BandFixture f;
  late User planner;

  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    planner = await f.addPlanner();
  });
  tearDownAll(() => pb.stop());

  Future<Map<String, dynamic>> newSet() async {
    final r = await f.admin.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Concert',
      'items': [
        {'id': 'one', 'type': 'song', 'song': uuid()},
      ],
    });
    r.expectStatus(200);
    return r.json;
  }

  Future<Map<String, dynamic>> stored(Object? id) async =>
      (await pb.superuser.view('setlists', id as String)).json;

  test('different fields are merged', () async {
    final s = await newSet();
    (await f.admin.patch('setlists', s['id'], {
      'venue': 'Hall',
      'revision': s['revision'],
    })).expectStatus(200);
    (await planner.patch('setlists', s['id'], {
      'items': <dynamic>[],
      'revision': s['revision'],
    })).expectStatus(200);
    final now = await stored(s['id']);
    expect(now['venue'], 'Hall');
    expect(now['items'], isEmpty);
  });

  test('the same field is a conflict that changes nothing', () async {
    final s = await newSet();
    final first = [
      {'id': 'two', 'type': 'song', 'song': uuid(), 'version': 'v', 'key': 'D'},
    ];
    (await f.admin.patch('setlists', s['id'], {
      'items': first,
      'revision': s['revision'],
    })).expectStatus(200);
    final r = await planner.patch('setlists', s['id'], {
      'items': <dynamic>[],
      'name': 'Other',
      'revision': s['revision'],
    });
    r.expectStatus(409);
    expect(r.field('data.items.code'), 'conflict');
    expect(r.field('data.name'), isNull);
    final now = await stored(s['id']);
    expect(now['items'], first);
    expect(now['name'], 'Concert');
    expect(now.containsKey('field_revs'), isTrue); // superuser only
    expect(
      (await planner.view('setlists', s['id'])).json.containsKey('field_revs'),
      isFalse,
    );
  });

  test('a change needs a base revision', () async {
    final s = await newSet();
    final r = await planner.patch('setlists', s['id'], {'name': 'x'});
    expect(r.status, 400);
    expect(r.field('data.revision.code'), 'missing_base_revision');
  });

  test('deleted meanwhile: the change is refused, not lost silently', () async {
    final s = await newSet();
    (await f.admin.patch('setlists', s['id'], {
      'deleted': true,
    })).expectStatus(200);
    final r = await planner.patch('setlists', s['id'], {
      'name': 'x',
      'revision': s['revision'],
    });
    r.expectStatus(409);
    expect(r.field('data.deleted.code'), 'deleted');
    // Restoring it with the change is possible.
    (await planner.patch('setlists', s['id'], {
      'deleted': false,
      'name': 'x',
      'revision': s['revision'],
    })).expectStatus(200);
    expect((await stored(s['id']))['name'], 'x');
  });

  test(
    'written at the same moment, one wins and the others learn it',
    () async {
      final s = await newSet();
      final results = await Future.wait([
        for (var i = 0; i < 8; i++)
          (i.isEven ? f.admin : planner).patch('setlists', s['id'], {
            'name': 'Name $i',
            'revision': s['revision'],
          }),
      ]);
      expect(results.where((r) => r.status == 200), hasLength(1));
      expect(results.where((r) => r.status == 409), hasLength(7));
      final winner = results.singleWhere((r) => r.status == 200);
      expect((await stored(s['id']))['name'], winner.json['name']);
    },
  );
}
