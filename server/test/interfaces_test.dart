// Every interface once without an account and once as a stranger: nobody
// outside gets a record of a group, and no route answers without signing in
// that is not meant to. A new collection or route is part of it by itself.
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// Routes for everybody: what the app asks first, invitations, addresses with
/// a secret in them.
const _open = [
  '/api/ssc/config',
  '/api/ssc/invites/{token}',
  '/api/ssc/setup',
  '/setup',
  '/setup/{file}',
  '/invite/{token}',
  '/.well-known/assetlinks.json',
  '/.well-known/apple-app-site-association',
  '/organization-request/{token}',
  '/reset-password/{token}',
  '/confirm-email/{token}',
  '/calendar/{file}',
  // Empty pages; what they show comes from the API after signing in.
  '/account',
  '/operator',
  '/pages/{file}',
  '/setlist',
  // Read before there is an account.
  '/api/ssc/legal',
  '/legal/{kind}',
  // With the secret of the address in a header; test/guest_sets_test.dart.
  '/api/ssc/guest-set',
];

void main() {
  late PocketBase pb;
  late BandFixture f;
  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    (await f.admin.patch('songs', song['id'] as String, {
      'share_groups': [f.id],
      'revision': song['revision'],
    })).expectStatus(200);
    Future<String> make(
      String collection,
      Map<String, dynamic> body, [
      Client? by,
    ]) async {
      final r = await (by ?? f.admin).post(collection, {
        'id': uuid(),
        'band': f.id,
        ...body,
      });
      r.expectStatus(200);
      return r.json['id'] as String;
    }

    final event = await make('events', {
      'title': 'E',
      'starts_at': '2027-01-01 18:00:00.000Z',
    });
    await make('event_replies', {
      'event': event,
      'user': f.member.id,
      'status': 'yes',
    }, f.member);
    await make('rehearsals', {'title': 'R'});
    final set = await make('setlists', {
      'name': 'S',
      'items': [
        {'id': 'i1', 'type': 'song', 'song': song['id']},
      ],
    });
    final post = await make('posts', {'title': 'P'});
    await make('post_reads', {'post': post, 'user': f.member.id}, f.member);
    await make('song_versions', {'song': song['id'], 'name': 'V'});
    await make('song_media', {
      'song': song['id'], 'organization': f.orgId, 'kind': 'link',
      'name': 'L', 'url': 'https://example.org/x', //
    });
    await make('group_marks', {'song': song['id'], 'data': <String, dynamic>{}});
    await make('stage_sessions', {'song': song['id'], 'active': true});
    (await pb.superuser.send(
      'POST',
      '/api/ssc/operator/guest-sets',
      body: {'mode': 'on'},
    )).expectStatus(200);
    (await f.admin.send(
      'POST',
      '/api/ssc/guest-sets',
      body: {
        'band': f.id,
        'set': set,
        'songs': [
          {'item': 'i1', 'title': 'Song', 'sections': <Object>[]},
        ],
      },
    )).expectStatus(200);
    (await f.member.post('annotations', {
      'id': uuid(), 'user': f.member.id, 'song': song['id'], 'data': <String, dynamic>{}, //
    })).expectStatus(200);
    (await f.member.send('POST', '/api/ssc/calendar-link')).expectStatus(200);
  });
  tearDownAll(() => pb.stop());

  test(
    'no collection shows a record to outsiders or lets them write',
    () async {
      final all = await pb.superuser.send(
        'GET',
        '/api/collections?perPage=200&filter=system%3Dfalse',
      );
      final names = [
        for (final c in all.json['items'] as List) (c as Map)['name'] as String,
      ];
      expect(names, containsAll([
          'songs', 'song_media', 'calendar_links', 'guest_sets', //
        ]));
      var seen = 0;
      for (final name in names) {
        final records = await pb.superuser.list(name);
        seen += records.isEmpty ? 0 : 1;
        for (final (who, client) in [
          ('guest', pb.guest),
          ('stranger', f.outsider),
        ]) {
          final r = await client.send('GET', '/api/collections/$name/records');
          final got = r.status == 200 ? r.json['items'] as List : const <dynamic>[];
          for (final x in got.cast<Map<String, dynamic>>()) {
            expect(
              who == 'stranger' && x['id'] == f.outsider.id,
              isTrue,
              reason: '$who sees $name ${x['id']}',
            );
          }
          for (final x in records.take(3)) {
            if (x['id'] == f.outsider.id || x['user'] == f.outsider.id) {
              continue;
            }
            final path = '/api/collections/$name/records/${x['id']}';
            expect(
              (await client.send('GET', path)).status,
              isNot(200),
              reason: '$who $name',
            );
            expect(
              (await client.send(
                'PATCH',
                path,
                body: {'deleted': true},
              )).status,
              isNot(200),
              reason: '$who changes $name',
            );
            expect(
              (await client.send('DELETE', path)).status,
              isNot(204),
              reason: '$who deletes $name',
            );
          }
        }
      }
      expect(seen, greaterThan(12), reason: 'there was something to protect');
    },
  );

  test('a read mark needs a post of that group', () async {
    final other = await f.outsider.post('bands', {'name': 'Other'});
    other.expectStatus(200);
    final post = await f.outsider.post('posts', {
      'id': uuid(),
      'band': other.json['id'],
      'title': 'Geheim',
    });
    post.expectStatus(200);
    final r = await f.admin.post('post_reads', {
      'id': uuid(),
      'band': f.id,
      'user': f.admin.id,
      'post': post.json['id'], //
    });
    expect(r.status, 400);
  });

  test('every other route needs an account', () async {
    final source = [
      for (final x in Directory('pb_hooks').listSync().whereType<File>())
        x.readAsStringSync(),
    ].join('\n');
    final routes = RegExp(
      r'routerAdd\(\s*"([A-Z]+)",\s*"([^"]+)"',
    ).allMatches(source).map((m) => (m[1]!, m[2]!)).toList();
    expect(routes.length, greaterThan(20));
    for (final (method, path) in routes) {
      if (_open.contains(path)) continue;
      final r = await pb.guest.send(
        method,
        path.replaceAll(RegExp(r'\{\w+\}'), uuid()),
        body: method == 'GET' ? null : const {},
      );
      expect(r.status, isIn([401, 403, 404]), reason: '$method $path');
    }
  });
}
