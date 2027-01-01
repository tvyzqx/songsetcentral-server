// Working together in a group: board, recordings and links, marks of the
// leaders, who plays what, timetable, turning pages together and the calendar
// address. Every role that must be refused, directly at the API.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// The start of an MP3 file: enough for the server to tell what it is.
final _mp3 = Uint8List.fromList([
  for (var i = 0; i < 5; i++) ...[0xff, 0xfb, 0x90, 0x64, ...List.filled(413, 0)],
]);

/// An MP4 with a picture track.
final _video = Uint8List.fromList([
  0, 0, 0, 24, ...'ftypmp42'.codeUnits, 0, 0, 0, 0, ...'mp42isom'.codeUnits, //
  0, 0, 0, 40, ...'moov'.codeUnits, 0, 0, 0, 32, ...'hdlr'.codeUnits, //
  0, 0, 0, 0, 0, 0, 0, 0, ...'vide'.codeUnits, ...List.filled(200, 0),
]);

int video() => String.fromCharCodes(_video).indexOf('vide');

void main() {
  late PocketBase pb;
  late BandFixture f, other;
  late User planner, leader;
  late Map<String, dynamic> song;

  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    other = await BandFixture.create(pb);
    planner = await f.addPlanner();
    leader = await f.addLeader();
    (await f.admin.patch('bands', f.id, {'kind': 'band'})).expectStatus(200);
    song = await f.createSong(f.admin);
  });
  tearDownAll(() => pb.stop());

  void refused(Response r) => expect(r.status, anyOf(400, 401, 403, 404));
  Future<Map<String, dynamic>> stored(String c, Object? id) async =>
      (await pb.superuser.view(c, id! as String)).json;
  Future<List<String>> ids(Client u, String c) async => [
        for (final r in await u.list(c).catchError((_) => <Map<String, dynamic>>[]))
          r['id'] as String,
      ];
  final strangers = <String, Client Function()>{
    'outsider': () => f.outsider,
    'leader of another group': () => other.admin,
    'member of another group': () => other.member,
    'guest': () => pb.guest,
  };

  group('board', () {
    Map<String, dynamic> post([String? band]) =>
        {'id': uuid(), 'band': band ?? f.id, 'title': 'Probe fällt aus', 'body': 'Text'};

    test('leaders write, planners and members only read', () async {
      for (final u in [f.admin, leader]) {
        final r = await u.post('posts', {...post(), 'created_by': f.member.id});
        r.expectStatus(200);
        expect(r.json['created_by'], u.id);
        expect(r.json['posted_at'], isNotEmpty);
        (await u.patch('posts', r.json['id'],
            {'pinned': true, 'revision': r.json['revision']})).expectStatus(200);
      }
      final one = await f.admin.post('posts', post());
      for (final u in [planner, f.member]) {
        expect(await ids(u, 'posts'), contains(one.json['id']));
        refused(await u.post('posts', post()));
        refused(await u.patch('posts', one.json['id'],
            {'title': 'x', 'revision': one.json['revision']}));
        refused(await u.patch('posts', one.json['id'],
            {'deleted': true, 'revision': one.json['revision']}));
      }
      expect((await stored('posts', one.json['id']))['title'], 'Probe fällt aus');
    });

    test('read: each for themselves, seen by them and the leaders', () async {
      final one = await f.admin.post('posts', post());
      Map<String, dynamic> read(User u, {String? band, String? of}) => {
            'id': uuid(), 'band': band ?? f.id, 'user': u.id, 'post': of ?? one.json['id'],
          };
      final mine = await f.member.post('post_reads', read(f.member));
      mine.expectStatus(200);
      refused(await f.member.post('post_reads', read(f.member)));
      refused(await f.member.post('post_reads', read(planner)));
      refused(await f.admin.post('post_reads', read(f.member)));
      expect(await ids(f.admin, 'post_reads'), contains(mine.json['id']));
      expect(await ids(leader, 'post_reads'), contains(mine.json['id']));
      expect(await ids(planner, 'post_reads'), isNot(contains(mine.json['id'])));
      final foreign = await other.admin.post('posts', post(other.id));
      refused(await f.member.post('post_reads', read(f.member, of: foreign.json['id'] as String)));
      for (final u in strangers.values) {
        expect(await ids(u(), 'post_reads'), isNot(contains(mine.json['id'])));
      }
      // Goes with the post when that is deleted for good.
      (await f.admin.patch('posts', one.json['id'], {'deleted': true, 'purged': true}))
          .expectStatus(200);
      expect(await ids(pb.superuser, 'post_reads'), isNot(contains(mine.json['id'])));
      expect((await stored('posts', one.json['id']))['body'], '');
    });

    for (final s in strangers.entries) {
      test('nothing for: ${s.key}', () async {
        final one = await f.admin.post('posts', post());
        expect(await ids(s.value(), 'posts'), isNot(contains(one.json['id'])));
        refused(await s.value().view('posts', one.json['id'] as String));
        refused(await s.value().post('posts', post()));
        refused(await s.value().patch('posts', one.json['id'], {'title': 'x', 'revision': 9999}));
      });
    }

    test('two changes of the same text are a conflict', () async {
      final one = await f.admin.post('posts', post());
      (await f.admin.patch('posts', one.json['id'],
          {'body': 'Eins', 'revision': one.json['revision']})).expectStatus(200);
      (await leader.patch('posts', one.json['id'],
          {'body': 'Zwei', 'revision': one.json['revision']})).expectStatus(409);
    });
  });

  group('recordings and links', () {
    Map<String, String> audio({String? band, String? song_, String? org}) => {
          'id': uuid(), 'organization': org ?? f.orgId, 'band': band ?? f.id,
          'song': song_ ?? song['id'] as String, 'kind': 'audio', 'name': 'Probe',
        };
    Future<Response> upload(Client u, Map<String, String> fields,
            [Uint8List? bytes, String name = 'a.mp3']) =>
        u.postMultipart('song_media', fields,
            fileField: 'file',
            bytes: bytes ?? _mp3,
            filename: name,
            contentType: 'application/octet-stream');
    Map<String, dynamic> link(String url) =>
        {...audio(), 'kind': 'link', 'name': 'Video', 'url': url};

    test('in a band everyone adds, and deletes only what they added', () async {
      final mine = await upload(f.member, audio());
      mine.expectStatus(200);
      expect(mine.json['size_bytes'], _mp3.length);
      expect(mine.json['created_by'], f.member.id);
      final theirs = await f.admin.post('song_media', link('https://example.org/x?a=1'));
      theirs.expectStatus(200);
      refused(await f.member.patch('song_media', theirs.json['id'], {'deleted': true}));
      refused(await planner.patch('song_media', mine.json['id'], {'name': 'x'}));
      final r = await f.member.patch(
          'song_media', mine.json['id'], {'name': 'Neu', 'url': 'https://x.org', 'size_bytes': 1});
      r.expectStatus(200);
      expect((r.json['name'], r.json['url'], r.json['size_bytes']), ('Neu', '', _mp3.length));
      (await leader.patch('song_media', mine.json['id'], {'deleted': true})).expectStatus(200);
      expect((await stored('song_media', theirs.json['id']))['deleted'], isFalse);
    });

    test('in a choir only the leaders add', () async {
      final choir = await BandFixture.create(pb);
      (await choir.admin.patch('bands', choir.id, {'kind': 'choir'})).expectStatus(200);
      final s = await choir.createSong(choir.admin);
      Map<String, String> of() =>
          audio(band: choir.id, song_: s['id'] as String, org: choir.orgId);
      refused(await upload(choir.member, of()));
      (await upload(choir.admin, of())).expectStatus(200);
    });

    test('no videos, no other files, no other addresses', () async {
      refused(await upload(f.admin, audio(), _video, 'a.mp4'));
      refused(await upload(f.admin, audio(), Uint8List.fromList('%PDF-1.4 x'.codeUnits), 'a.mp3'));
      refused(await f.admin.post('song_media', audio()));
      for (final url in ['javascript:alert(1)', 'file:///etc/passwd', 'x', '', 'https://a b']) {
        refused(await f.admin.post('song_media', link(url)));
      }
      refused(await upload(f.admin, {...audio(), 'kind': 'link', 'url': 'https://x.org'}));
      final withoutPicture = Uint8List.fromList([
        for (final b in _video) b,
      ])..setRange(video(), video() + 4, 'soun'.codeUnits);
      (await upload(f.admin, audio(), withoutPicture, 'a.m4a')).expectStatus(200);
    });

    test('the usual kinds of recordings', () async {
      List<int> t(String s) => s.codeUnits;
      final kinds = {
        'tag.mp3': [...t('ID3'), 3, 0, 0, 0, 0, 0, 10, ...List.filled(10, 0), ..._mp3],
        'a.wav': [...t('RIFF'), 36, 0, 0, 0, ...t('WAVEfmt '), 16, 0, 0, 0, 1, 0, 1, 0, ...List.filled(40, 0)],
        'a.ogg': [...t('OggS'), 0, 2, ...List.filled(22, 0), ...t('\x7fFLAC'), ...List.filled(60, 0)],
        'opus.ogg': [...t('OggS'), 0, 2, ...List.filled(22, 0), ...t('OpusHead'), ...List.filled(60, 0)],
        'a.flac': [...t('fLaC'), 0, 0, 0, 0x22, ...List.filled(60, 0)],
        'a.m4a': [0, 0, 0, 28, ...t('ftypM4A '), 0, 0, 0, 0, ...t('M4A mp42'), ...List.filled(60, 0)],
        'a.aac': [0xff, 0xf1, 0x50, 0x80, ...List.filled(60, 0)],
      };
      for (final k in kinds.entries) {
        final r = await upload(f.admin, audio(), Uint8List.fromList(k.value), k.key);
        expect(r.status, 200, reason: '${k.key}: ${r.raw.body}');
      }
    });

    test('counts against the storage', () async {
      Future<int> used() async => (await f.admin
              .send('GET', '/api/ssc/organizations/${f.orgId}/storage'))
          .json['used_bytes'] as int;
      final before = await used();
      final one = await upload(f.admin, audio());
      expect(await used(), before + _mp3.length);
      (await f.admin.patch('song_media', one.json['id'], {'deleted': true, 'purged': true}))
          .expectStatus(200);
      expect(await used(), before);
      expect((await stored('song_media', one.json['id']))['file'], '');
    });

    test('goes with the song, and with the share', () async {
      final s = await f.createSong(f.admin);
      final one = await upload(f.member, audio(song_: s['id'] as String));
      one.expectStatus(200);
      final share = (await f.admin.list('song_shares', filter: 'song = "${s['id']}"')).single;
      (await f.admin.patch('song_shares', share['id'], {'deleted': true})).expectStatus(200);
      expect(await ids(f.member, 'song_media'), isNot(contains(one.json['id'])));
      refused(await upload(f.member, audio(song_: s['id'] as String)));
      final now = await f.admin.view('songs', s['id'] as String);
      (await f.admin.patch('songs', s['id'], {'deleted': true, 'revision': now.json['revision']}))
          .expectStatus(200);
      expect((await stored('song_media', one.json['id']))['deleted'], isTrue);
    });

    for (final s in strangers.entries) {
      test('nothing for: ${s.key}', () async {
        final one = await upload(f.admin, audio());
        expect(await ids(s.value(), 'song_media'), isNot(contains(one.json['id'])));
        refused(await s.value().view('song_media', one.json['id'] as String));
        refused(await upload(s.value(), audio()));
        refused(await s.value().patch('song_media', one.json['id'], {'deleted': true}));
        // The file itself, without and with a token of theirs.
        final path = '/api/files/song_media/${one.json['id']}/${one.json['file']}';
        refused(await s.value().send('GET', path));
      });
    }

    test('not for a song of another organization', () async {
      final foreign = await other.createSong(other.admin);
      refused(await upload(f.admin, audio(song_: foreign['id'] as String)));
      refused(await upload(f.admin, audio(org: other.orgId)));
    });
  });

  group('marks of the leaders', () {
    Map<String, dynamic> marks([Object? data]) => {
          'id': uuid(), 'band': f.id, 'song': song['id'],
          'data': data ?? {'a': {'l': 'score//P1', 's': {'a': 1}}},
        };

    test('only leaders draw, the group sees it, strokes are joined', () async {
      final r = await f.admin.post('group_marks', marks());
      r.expectStatus(200);
      for (final u in [f.member, planner]) {
        expect(await ids(u, 'group_marks'), contains(r.json['id']));
        refused(await u.patch('group_marks', r.json['id'], {'data': {'b': {'l': 'x', 's': 1}}}));
        refused(await u.post('group_marks', marks()));
      }
      refused(await leader.post('group_marks', marks())); // One per song.
      (await leader.patch('group_marks', r.json['id'],
          {'data': {'b': {'l': 'score//P1', 's': {'a': 2}}}})).expectStatus(200);
      expect(((await stored('group_marks', r.json['id']))['data'] as Map).keys, {'a', 'b'});
      for (final s in strangers.values) {
        expect(await ids(s(), 'group_marks'), isNot(contains(r.json['id'])));
        refused(await s().patch('group_marks', r.json['id'], {'data': <String, Object>{}}));
      }
      refused(await f.admin.patch('group_marks', r.json['id'], {'band': other.id}));
    });
  });

  group('who plays what', () {
    Map<String, dynamic> set(Object cast) => {
          'id': uuid(), 'band': f.id, 'name': 'Set', 'items': <Object>[], 'cast': cast,
        };

    test('a set puts its people into the lineup', () async {
      final r = await planner.post('setlists', set([
        {'id': '1', 'user': f.member.id, 'part': 'Gitarre'},
        {'id': '2', 'user': f.admin.id, 'part': 'Bass', 'away': true},
        {'id': '3', 'name': 'Gast', 'part': 'Trompete'},
      ]));
      r.expectStatus(200);
      expect(r.json['lineup_custom'], isTrue);
      expect(r.json['lineup'], [f.member.id]);
      final cleared = await planner.patch('setlists', r.json['id'],
          {'cast': <Object>[], 'revision': r.json['revision']});
      expect(cleared.json['lineup_custom'], isFalse);
      expect(cleared.json['lineup'], isEmpty);
      final empty = await planner.patch('setlists', r.json['id'],
          {'cast': '', 'revision': cleared.json['revision']});
      empty.expectStatus(200);
    });

    test('only people of the organization, and only a list', () async {
      for (final cast in <Object>[
        [{'id': '1', 'user': f.outsider.id}],
        [{'id': '1', 'user': other.admin.id}],
        {'a': 1},
        ['x'],
        [{'id': '1', 'part': 'x' * 300}],
      ]) {
        refused(await f.admin.post('setlists', set(cast)));
        refused(await f.admin.post('events', {
          'id': uuid(), 'band': f.id, 'title': 'K', 'starts_at': '2027-05-01 18:00:00Z', 'cast': cast,
        }));
      }
      refused(await f.member.post('setlists', set(<Object>[])));
    });

    test('an app that does not know it changes nothing', () async {
      final r = await f.admin.post('setlists', set([{'id': '1', 'user': f.member.id}]));
      final after = await f.admin.patch(
          'setlists', r.json['id'], {'name': 'Neu', 'revision': r.json['revision']});
      expect(after.json['cast'], r.json['cast']);
      expect(after.json['lineup'], [f.member.id]);
    });
  });

  test('a rehearsal has a timetable', () async {
    final r = await planner.post('rehearsals', {
      'id': uuid(), 'band': f.id, 'title': 'Probe',
      'plan': {'order': ['a'], 'minutes': {'a': 10}},
    });
    r.expectStatus(200);
    refused(await planner.patch('rehearsals', r.json['id'],
        {'plan': [1], 'revision': r.json['revision']}));
    refused(await f.member.patch('rehearsals', r.json['id'],
        {'plan': <String, Object>{}, 'revision': r.json['revision']}));
    final after = await planner.patch(
        'rehearsals', r.json['id'], {'title': 'Neu', 'revision': r.json['revision']});
    expect(after.json['plan'], r.json['plan']);
  });

  test('joined notes do not become the default version', () async {
    final s = await f.createSong(f.admin);
    Future<Map<String, dynamic>> version(bool joined) async {
      final r = await f.admin.post('song_versions', {
        'id': uuid(), 'band': f.id, 'song': s['id'], 'name': 'V', 'joined': joined,
      });
      r.expectStatus(200);
      return r.json;
    }
    expect((await version(true))['is_default'], isFalse);
    expect((await version(false))['is_default'], isTrue);
    expect((await version(false))['is_default'], isFalse);
  });

  group('turning pages together', () {
    test('leaders and planners lead, everyone of the group follows', () async {
      final r = await planner.post('stage_sessions', {
        'id': uuid(), 'band': f.id, 'song': song['id'], 'active': true,
        'place': {'bar': 3}, 'leader': f.member.id,
      });
      r.expectStatus(200);
      expect(r.json['leader'], planner.id);
      refused(await planner.post('stage_sessions', {'id': uuid(), 'band': f.id}));
      final taken = await f.admin.patch('stage_sessions', r.json['id'], {'place': {'bar': 4}});
      expect(taken.json['leader'], f.admin.id);
      expect(await ids(f.member, 'stage_sessions'), [r.json['id']]);
      refused(await f.member.patch('stage_sessions', r.json['id'], {'active': false}));
      refused(await f.admin.patch('stage_sessions', r.json['id'], {'place': [1]}));
      for (final s in strangers.values) {
        expect(await ids(s(), 'stage_sessions'), isEmpty);
        refused(await s().patch('stage_sessions', r.json['id'], {'active': false}));
      }
    });
  });

  group('calendar address', () {
    Future<(int, String)> open(String url) async {
      final http = HttpClient();
      try {
        final path = Uri.parse(url).path;
        final r = await (await http.getUrl(pb.baseUrl.resolve(path))).close();
        return (r.statusCode, await r.transform(utf8.decoder).join());
      } finally {
        http.close();
      }
    }

    Future<String> make(User u, [String lang = 'de']) async {
      final r = await u.send('POST', '/api/ssc/calendar-link', body: {'lang': lang});
      r.expectStatus(200);
      return r.json['url'] as String;
    }

    test('shows the dates of the own groups until it is revoked', () async {
      (await f.admin.post('events', {
        'id': uuid(), 'band': f.id, 'title': 'Konzert; groß, schön', 'location': 'Ä' * 100,
        'starts_at': '2027-05-01 18:00:00Z', 'notes': 'a\nb',
      })).expectStatus(200);
      (await other.admin.post('events', {
        'id': uuid(), 'band': other.id, 'title': 'Fremd', 'starts_at': '2027-05-01 18:00:00Z',
      })).expectStatus(200);
      var url = await make(f.member);
      final (status, body) = await open(url);
      expect(status, 200);
      expect(body, contains(r'SUMMARY:The Band: Konzert\; groß\, schön'));
      expect(body, contains('DTSTART:20270501T180000Z'));
      expect(body, contains(r'Notizen: a\nb'));
      expect(body, isNot(contains('Fremd')));
      for (final line in body.split('\r\n')) {
        expect(utf8.encode(line).length, lessThanOrEqualTo(75));
      }
      // In the language of the app, and in English for one it does not know.
      for (final (lang, notes) in [
        ('es', 'Notas'), ('fr', 'Notes'), ('it', 'Note'), ('pt', 'Notes'),
      ]) {
        expect((await open(await make(f.member, lang))).$2, contains('$notes: a'));
      }
      // A new address ends the old one.
      url = await make(f.member);
      final second = await make(f.member);
      expect((await open(url)).$1, 404);
      expect((await open(second)).$1, 200);
      (await f.member.send('DELETE', '/api/ssc/calendar-link')).expectStatus(200);
      expect((await open(second)).$1, 404);
      expect((await open('/calendar/${'a' * 40}.ics')).$1, 404);
    });

    test('is empty after leaving, gone with the account, and never listed', () async {
      final gone = await f.addPlanner();
      final url = await make(gone);
      expect((await open(url)).$2, contains('VEVENT'));
      final m = await f.membershipOf(gone);
      (await f.admin.patch('memberships', m['id'], {'deleted': true})).expectStatus(200);
      expect((await open(url)).$2, isNot(contains('VEVENT')));
      for (final u in [f.admin, f.member, gone, pb.guest]) {
        refused(await u.send('GET', '/api/collections/calendar_links/records'));
      }
      refused(await pb.guest.send('POST', '/api/ssc/calendar-link'));
      (await pb.superuser.delete('users', gone.id)).expectStatus(204);
      expect((await open(url)).$1, 404);
    });
  });

  test('deleting the group takes everything along', () async {
    final b = await BandFixture.create(pb);
    final post = await b.admin.post('posts', {'id': uuid(), 'band': b.id, 'title': 'x'});
    (await b.admin.delete('bands', b.id)).expectStatus(204);
    expect((await stored('posts', post.json['id']))['deleted'], isTrue);
  });
}
