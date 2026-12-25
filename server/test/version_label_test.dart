import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// The version label of a song (ADR-0077, #1509): free text of at most 40
/// characters, trimmed, and a link field like the group ID and the language
/// (last writer wins, never part of the conflict check).
void main() {
  late PocketBase pb;

  setUpAll(() async => pb = await PocketBase.start());
  tearDownAll(() => pb.stop());

  Future<Map<String, dynamic>> view(Client c, String id) async {
    final r = await c.view('songs', id);
    r.expectStatus(200);
    return r.json;
  }

  test('a new song has no label', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    expect(song['version_label'], '');
  });

  test('songs are created with a label, which is trimmed', () async {
    final f = await BandFixture.create(pb);
    final r = await f.admin.post('songs', {
      'id': uuid(),
      'organization': f.orgId,
      'title': 'Song',
      'work_id': uuid(),
      'version_label': '  Akustik  ',
    });
    r.expectStatus(200);
    expect(r.json['version_label'], 'Akustik');
  });

  test(
    'the label needs no base revision and keeps the content revision',
    () async {
      final f = await BandFixture.create(pb);
      final song = await f.createSong(f.admin);
      final r = await f.admin.patch('songs', song['id'] as String, {
        'version_label': ' Short ',
      });
      r.expectStatus(200);
      expect(r.json['version_label'], 'Short');
      expect(r.json['revision'], greaterThan(song['revision'] as int));
      expect(r.json['content_revision'], song['content_revision']);

      final cleared = await f.admin.patch('songs', song['id'] as String, {
        'version_label': '   ',
      });
      cleared.expectStatus(200);
      expect(cleared.json['version_label'], '');
    },
  );

  test('the label is set together with the group', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    final work = uuid();
    final r = await f.admin.patch('songs', song['id'] as String, {
      'work_id': work,
      'version_label': 'Live',
    });
    r.expectStatus(200);
    expect(r.json['work_id'], work);
    expect(r.json['version_label'], 'Live');
    expect(r.json['content_revision'], song['content_revision']);
  });

  test(
    'a text change based on a revision before a label is no conflict',
    () async {
      final f = await BandFixture.create(pb, memberIsLibrarian: true);
      final song = await f.createSong(f.admin);
      (await f.member.patch('songs', song['id'] as String, {
        'version_label': 'Acoustic',
      })).expectStatus(200);
      final r = await f.admin.patch('songs', song['id'] as String, {
        'chordpro': '{title: Song}\nChanged',
        'revision': song['revision'],
      });
      r.expectStatus(200);
      // The label of the librarian stays.
      expect(r.json['version_label'], 'Acoustic');
    },
  );

  test('a label with a text change still needs the base revision', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    final r = await f.admin.patch('songs', song['id'] as String, {
      'title': 'Changed',
      'version_label': 'Acoustic',
    });
    expect(r.status, 400);
    final stored = await view(f.admin, song['id'] as String);
    expect(stored['title'], song['title']);
    expect(stored['version_label'], '');
  });

  test(
    'the label keeps the last editor: leaders still edit their own songs',
    () async {
      final f = await BandFixture.create(pb, memberIsLibrarian: true);
      final leader = await f.addLeader();
      final song = await f.createSong(leader);
      final labelled = await f.member.patch('songs', song['id'] as String, {
        'version_label': 'Acoustic',
      });
      labelled.expectStatus(200);
      expect(labelled.json['updated_by'], leader.id);
      (await leader.patch('songs', song['id'] as String, {
        'title': 'Still mine',
        'revision': labelled.json['revision'],
      })).expectStatus(200);
    },
  );

  test('leaders label their own songs', () async {
    final f = await BandFixture.create(pb);
    final leader = await f.addLeader();
    final song = await f.createSong(leader);
    (await leader.patch('songs', song['id'] as String, {
      'version_label': 'Short',
    })).expectStatus(200);
  });

  test('a label of 40 characters is stored, a longer one refused', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    final longest = 'ä' * 40;
    final ok = await f.admin.patch('songs', song['id'] as String, {
      'version_label': '  $longest  ',
    });
    ok.expectStatus(200);
    expect(ok.json['version_label'], longest);

    final r = await f.admin.patch('songs', song['id'] as String, {
      'version_label': 'a' * 41,
    });
    expect(r.status, 400);
    expect(
      (await view(f.admin, song['id'] as String))['version_label'],
      longest,
    );
  });

  test('a label with a line break or a tab is refused', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    for (final label in ['Two\nlines', 'A\tB']) {
      final r = await f.admin.patch('songs', song['id'] as String, {
        'version_label': label,
      });
      expect(r.status, 400, reason: label);
    }
    expect((await view(f.admin, song['id'] as String))['version_label'], '');
  });

  test('the delta pull carries a label change', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin);
    final cursor = song['revision'] as int;
    (await f.admin.patch('songs', song['id'] as String, {
      'version_label': 'Live',
    })).expectStatus(200);
    final changed = await f.member.list(
      'songs',
      filter: 'organization = "${f.orgId}" && revision > $cursor',
    );
    expect(changed.single['version_label'], 'Live');
  });
}
