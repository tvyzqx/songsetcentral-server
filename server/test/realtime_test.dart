// Live events after a right was taken away. The app takes them as a sign to
// sync, PocketBase offers them to everybody who signs in, and a connection
// stays open while rights change.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// The ids of the records [user] gets live events of.
Future<(Set<String>, Future<void> Function())> _subscribe(
  PocketBase pb,
  Client user,
  List<String> collections,
) async {
  final http = HttpClient();
  final request = await http.getUrl(pb.baseUrl.resolve('/api/realtime'));
  request.headers.set('Accept', 'text/event-stream');
  final response = await request.close();
  final ids = <String>{};
  final client = Completer<String>();
  final listening = response
      .transform(utf8.decoder)
      .transform(const LineSplitter())
      .listen((line) {
        if (!line.startsWith('data:')) return;
        final data = jsonDecode(line.substring(5)) as Map<String, dynamic>;
        if (data['clientId'] case final String id when !client.isCompleted) {
          client.complete(id);
        }
        if (data['record'] case final Map<String, dynamic> record) {
          ids.add('${record['collectionName']}/${record['id']}');
        }
      }, onError: (_) {});
  (await user.send(
    'POST',
    '/api/realtime',
    body: {
      'clientId': await client.future,
      'subscriptions': [for (final c in collections) '$c/*'],
    },
  )).expectStatus(204);
  return (
    ids,
    () async {
      await listening.cancel();
      http.close(force: true);
    },
  );
}

void main() {
  late PocketBase pb;
  late BandFixture f;

  setUp(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
  });
  tearDown(() => pb.stop());

  Future<String> song(String title) async {
    final r = await f.admin.post('songs', {
      'id': uuid(),
      'organization': f.orgId,
      'title': title,
      'share_groups': [f.id],
    });
    r.expectStatus(200);
    return r.json['id'] as String;
  }

  Future<void> rename(String id) async {
    final now = (await f.admin.view('songs', id)).json['revision'];
    (await f.admin.patch('songs', id, {
      'title': 'Changed',
      'revision': now,
    })).expectStatus(200);
  }

  Future<void> settle() =>
      Future<void>.delayed(const Duration(milliseconds: 700));

  test('a member gets them, a stranger and a guest do not', () async {
    final (member, stopMember) = await _subscribe(pb, f.member, ['songs']);
    final (stranger, stopStranger) = await _subscribe(pb, f.outsider, [
      'songs',
      'song_versions',
      'song_shares',
      'users',
      'bands',
    ]);
    final (guest, stopGuest) = await _subscribe(pb, pb.guest, ['songs']);
    final id = await song('Live');
    await rename(id);
    await settle();
    expect(member, contains('songs/$id'));
    expect(stranger, isEmpty);
    expect(guest, isEmpty);
    await stopMember();
    await stopStranger();
    await stopGuest();
  });

  test('they end with the withdrawal of a song', () async {
    final id = await song('Withdrawn');
    final (events, stop) = await _subscribe(pb, f.member, ['songs']);
    final share = (await f.admin.list(
      'song_shares',
      filter: 'song = "$id"',
    )).single;
    (await f.admin.patch('song_shares', share['id'] as String, {
      'deleted': true,
    })).expectStatus(200);
    await settle();
    events.clear();
    await rename(id);
    await settle();
    expect(events, isEmpty);
    await stop();
  });

  test('they end when the person leaves the organization, on the open '
      'connection', () async {
    final id = await song('Left');
    final (events, stop) = await _subscribe(pb, f.member, [
      'songs',
      'memberships',
      'bands',
    ]);
    final membership = (await pb.superuser.list(
      'org_memberships',
      filter: 'user = "${f.member.id}"',
    )).single;
    (await f.admin.patch('org_memberships', membership['id'] as String, {
      'deleted': true,
    })).expectStatus(200);
    await settle();
    events.clear();
    await rename(id);
    final later = await song('After');
    await settle();
    expect(events, isNot(contains('songs/$id')));
    expect(events, isNot(contains('songs/$later')));
    await stop();
  });
}
