// Versions of a song in a group (docs/KONZEPT.md section 4a), directly
// through the API: every role against every edit policy, merging, conflicts,
// locking, the default version, history and scores.
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

const _policies = ['locked', 'leaders', 'all'];

void main() {
  late PocketBase pb;
  // The group is an orchestra (new versions: leaders only); `band` is a band
  // (everyone).
  late BandFixture f;
  late String band;
  late Map<String, User> roles;
  late String songId;

  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    (await f.admin.patch('bands', f.id, {
      'kind': 'orchestra',
    })).expectStatus(200);
    final second = await f.admin.post('bands', {
      'name': 'Band',
      'kind': 'band',
      'organization': f.orgId,
    });
    second.expectStatus(200);
    band = second.json['id'] as String;
    final librarian = await pb.signUp('Librarian');
    await BandFixture.addMember(pb, f.id, librarian);
    final m = await pb.superuser.list(
      'org_memberships',
      filter: 'user = "${librarian.id}"',
    );
    (await pb.superuser.patch('org_memberships', m.single['id'] as String, {
      'role': 'librarian',
    })).expectStatus(200);
    // An organization admin who is in no group.
    final orgAdmin = await pb.signUp('OrgAdmin');
    await BandFixture.addOrgMember(pb, f.orgId, orgAdmin, role: 'admin');
    final otherGroup = await pb.signUp('OtherGroup');
    await BandFixture.addMember(pb, band, otherGroup, role: 'admin');
    roles = {
      'org admin': orgAdmin,
      'leader': await f.addLeader(),
      'planner': await f.addPlanner(),
      'librarian': librarian,
      'member': f.member,
      'leader of another group': otherGroup,
      'outsider': f.outsider,
    };
    final s = await f.admin.post('songs', {
      'id': uuid(),
      'organization': f.orgId,
      'title': 'Song',
      'chordpro': '[C]La',
      'share_groups': [f.id, band],
    });
    s.expectStatus(200);
    songId = s.json['id'] as String;
  });
  tearDownAll(() => pb.stop());

  Future<Response> post(
    Client user, {
    String? group,
    Map<String, dynamic> data = const {},
  }) => user.post('song_versions', {
    'id': uuid(),
    'band': group ?? f.id,
    'song': songId,
    'name': 'Version',
    ...data,
  });

  Future<Map<String, dynamic>> version(
    String policy, {
    Map<String, dynamic> data = const {},
  }) async {
    final r = await post(f.admin, data: {'edit_policy': policy, ...data});
    r.expectStatus(200);
    return r.json;
  }

  Future<Map<String, dynamic>> stored(Object? id) async =>
      (await pb.superuser.view('song_versions', id as String)).json;

  group('every role against every edit policy', () {
    const mayLead = {'org admin', 'leader'};
    const inGroup = {'org admin', 'leader', 'planner', 'librarian', 'member'};
    for (final policy in _policies) {
      for (final role in [
        'org admin',
        'leader',
        'planner',
        'librarian',
        'member',
        'leader of another group',
        'outsider',
      ]) {
        final allowed = switch (policy) {
          'locked' => false,
          'leaders' => mayLead.contains(role),
          _ => inGroup.contains(role),
        };
        test('$role ${allowed ? 'changes' : 'cannot change'} the content of '
            'a version with "$policy"', () async {
          final v = await version(policy);
          final r = await roles[role]!.patch('song_versions', v['id'], {
            'tempo': 99,
            'revision': v['revision'],
          });
          final now = await stored(v['id']);
          if (allowed) {
            r.expectStatus(200);
            expect(now['tempo'], 99);
          } else {
            expect(r.status, inGroup.contains(role) ? 403 : 404);
            if (inGroup.contains(role)) {
              expect(
                r.field('data.edit_policy.code'),
                policy == 'locked' ? 'locked' : 'leaders_only',
              );
            }
            expect(now['tempo'], 0);
            expect(now['revision'], v['revision']);
          }
        });

        test('$role ${mayLead.contains(role) ? 'changes' : 'cannot change'} '
            'who may edit a version with "$policy"', () async {
          final v = await version(policy);
          final to = policy == 'all' ? 'leaders' : 'all';
          final r = await roles[role]!.patch('song_versions', v['id'], {
            'edit_policy': to,
          });
          expect(r.status == 200, mayLead.contains(role), reason: '$r');
          expect(
            (await stored(v['id']))['edit_policy'],
            mayLead.contains(role) ? to : policy,
          );
        });

        final deletes = mayLead.contains(role) && policy != 'locked';
        test('$role ${deletes ? 'deletes' : 'cannot delete'} a version with '
            '"$policy"', () async {
          final v = await version(policy);
          final r = await roles[role]!.patch('song_versions', v['id'], {
            'deleted': true,
          });
          expect(r.status == 200, deletes, reason: '$r');
          expect((await stored(v['id']))['deleted'], deletes);
          expect(
            (await roles[role]!.delete('song_versions', v['id'])).status,
            isNot(204),
          );
        });
      }
    }

    test('without signing in there is nothing to see or change', () async {
      final v = await version('all');
      final guest = Client(pb);
      expect(await guest.list('song_versions'), isEmpty);
      expect((await guest.view('song_versions', v['id'])).status, 404);
      expect(
        (await guest.patch('song_versions', v['id'], {'name': 'x'})).status,
        404,
      );
      expect((await post(guest)).status, anyOf(400, 401, 403));
    });
  });

  group('creating versions', () {
    test('in an orchestra only the leaders', () async {
      for (final MapEntry(key: role, value: user) in roles.entries) {
        final r = await post(user);
        final leads = role == 'leader' || role == 'org admin';
        expect(r.status == 200, leads, reason: '$role: $r');
        if (leads) expect(r.json['edit_policy'], 'leaders');
      }
    });

    test('in a band every member; only leaders set the policy', () async {
      final member = await pb.signUp('BandMember');
      await BandFixture.addMember(pb, band, member);
      final r = await post(
        member,
        group: band,
        data: {'edit_policy': 'locked', 'created_by': f.admin.id},
      );
      r.expectStatus(200);
      expect(r.json['edit_policy'], 'all');
      expect(r.json['created_by'], member.id);
      expect((await post(f.member, group: band)).status, 400);
    });

    test('the group chooses the policy of new versions', () async {
      final g = await BandFixture.create(pb);
      final s = await g.createSong(g.admin);
      Future<int> create() async => (await g.member.post('song_versions', {
        'id': uuid(),
        'band': g.id,
        'song': s['id'],
        'name': 'V',
      })).status;
      // Without kind and choice: the safe one.
      expect(await create(), 403);
      (await g.admin.patch('bands', g.id, {
        'version_policy': 'all',
      })).expectStatus(200);
      expect(await create(), 200);
      expect(
        (await g.member.patch('bands', g.id, {
          'version_policy': 'leaders',
        })).status,
        404,
      );
      final planner = await g.addPlanner();
      expect(
        (await planner.patch('bands', g.id, {
          'version_policy': 'leaders',
        })).status,
        404,
      );
    });

    test('only for songs shared with the group', () async {
      final s = await f.admin.post('songs', {
        'id': uuid(),
        'organization': f.orgId,
        'title': 'Band only',
        'share_groups': [band],
      });
      final r = await f.admin.post('song_versions', {
        'id': uuid(),
        'band': f.id,
        'song': s.json['id'],
        'name': 'V',
      });
      expect(r.status, 400);
      final g = await BandFixture.create(pb);
      final foreign = await g.createSong(g.admin);
      expect((await post(f.admin, data: {'song': foreign['id']})).status, 400);
    });
  });

  group('changing at the same time', () {
    test('different fields are merged', () async {
      final v = await version('all');
      (await f.admin.patch('song_versions', v['id'], {
        'tempo': 120,
        'revision': v['revision'],
      })).expectStatus(200);
      (await f.member.patch('song_versions', v['id'], {
        'style': 'Swing',
        'revision': v['revision'],
      })).expectStatus(200);
      final now = await stored(v['id']);
      expect(now['tempo'], 120);
      expect(now['style'], 'Swing');
      expect(now['updated_by'], f.member.id);
    });

    test('the same field is a conflict that changes nothing', () async {
      final v = await version('all');
      (await f.admin.patch('song_versions', v['id'], {
        'tempo': 120,
        'revision': v['revision'],
      })).expectStatus(200);
      final r = await f.member.patch('song_versions', v['id'], {
        'tempo': 90,
        'notes': 'slower',
        'revision': v['revision'],
      });
      r.expectStatus(409);
      expect(r.field('data.tempo.code'), 'conflict');
      expect(r.field('data.notes'), isNull);
      final now = await stored(v['id']);
      expect(now['tempo'], 120);
      expect(now['notes'], '');
      // The same value is none.
      (await f.member.patch('song_versions', v['id'], {
        'tempo': 120,
        'notes': 'same',
        'revision': v['revision'],
      })).expectStatus(200);
    });

    test('a content change needs a base revision', () async {
      final v = await version('all');
      final r = await f.member.patch('song_versions', v['id'], {'tempo': 1});
      expect(r.status, 400);
      expect(r.field('data.revision.code'), 'missing_base_revision');
    });

    test('moves a song by up to three octaves', () async {
      final v = await version('all');
      for (final (steps, ok) in [
        (-36, true), (36, true), (-37, false), (37, false), (1.5, false), //
      ]) {
        final now = await stored(v['id']);
        final r = await f.member.patch('song_versions', v['id'],
            {'transpose': steps, 'revision': now['revision']});
        expect(r.status, ok ? 200 : 400, reason: '$steps $r');
        expect((await stored(v['id']))['transpose'],
            ok ? steps : now['transpose']);
      }
    });

    test('many writers at the same moment lose nothing', () async {
      final v = await version('all');
      final fields = {
        'tempo': 111,
        'style': 'Halftime',
        'notes': 'N',
        'song_key': 'D',
        'time_signature': '6/8',
        'transpose': 2,
      };
      Future<void> write(User user, String field, Object value) async {
        for (var i = 0; ; i++) {
          final r = await user.patch('song_versions', v['id'], {
            field: value,
            'revision': v['revision'],
          });
          if (r.status == 200) return;
          expect(r.status, 409, reason: '$r');
          expect(r.field('data.revision.code'), 'stale', reason: '$r');
          expect(i, lessThan(50));
        }
      }

      await Future.wait([
        for (final (i, e) in fields.entries.indexed)
          write(i.isEven ? f.member : f.admin, e.key, e.value),
      ]);
      final now = await stored(v['id']);
      for (final e in fields.entries) {
        expect(now[e.key], e.value, reason: e.key);
      }
    });

    test('the same field written at the same moment is taken once', () async {
      final v = await version('all');
      final results = await Future.wait([
        for (var i = 1; i <= 8; i++)
          f.member.patch('song_versions', v['id'], {
            'tempo': i,
            'revision': v['revision'],
          }),
      ]);
      expect(results.where((r) => r.status == 200), hasLength(1));
      expect(results.where((r) => r.status == 409), hasLength(7));
    });

    test('locked meanwhile: an offline change is refused', () async {
      final v = await version('all');
      (await f.admin.patch('song_versions', v['id'], {
        'edit_policy': 'locked',
      })).expectStatus(200);
      final r = await f.member.patch('song_versions', v['id'], {
        'tempo': 77,
        'revision': v['revision'],
      });
      r.expectStatus(403);
      expect(r.field('data.edit_policy.code'), 'locked');
      // Unlocking and changing in one request does not work around it.
      final both = await f.admin.patch('song_versions', v['id'], {
        'edit_policy': 'all',
        'tempo': 77,
        'revision': v['revision'],
      });
      both.expectStatus(403);
      expect((await stored(v['id']))['edit_policy'], 'locked');
      expect((await stored(v['id']))['tempo'], 0);
    });

    test('deleted meanwhile: an offline change is refused', () async {
      final v = await version('all');
      (await f.admin.patch('song_versions', v['id'], {
        'deleted': true,
      })).expectStatus(200);
      final r = await f.member.patch('song_versions', v['id'], {
        'tempo': 77,
        'revision': v['revision'],
      });
      r.expectStatus(403);
      expect(r.field('data.edit_policy.code'), 'deleted');
      expect((await stored(v['id']))['tempo'], 0);
    });

    test('purged: nobody writes into what is left of it', () async {
      final v = await version('all');
      for (final change in ['deleted', 'purged']) {
        (await f.admin.patch('song_versions', v['id'], {
          change: true,
        })).expectStatus(200);
      }
      for (final user in [f.member, f.admin]) {
        final now = await stored(v['id']);
        final r = await user.patch('song_versions', v['id'], {
          'chordpro': 'hidden',
          'revision': now['revision'],
        });
        r.expectStatus(403);
      }
      expect((await stored(v['id']))['chordpro'], '');
    });
  });

  group('the default version', () {
    late BandFixture g;
    late String s;

    setUp(() async {
      g = await BandFixture.create(pb);
      s = (await g.createSong(g.admin))['id'] as String;
    });

    Future<Map<String, dynamic>> add({bool isDefault = false}) async {
      final r = await g.admin.post('song_versions', {
        'id': uuid(),
        'band': g.id,
        'song': s,
        'name': 'V',
        'edit_policy': 'all',
        'is_default': isDefault,
      });
      r.expectStatus(200);
      return r.json;
    }

    Future<List<Object?>> defaults() async => [
      for (final v in await pb.superuser.list(
        'song_versions',
        filter: 'song = "$s" && is_default = true',
      ))
        v['id'],
    ];

    test('is the first one, then the chosen one, and always one', () async {
      final one = await add();
      expect(await defaults(), [one['id']]);
      final two = await add();
      expect(await defaults(), [one['id']]);
      final three = await add(isDefault: true);
      expect(await defaults(), [three['id']]);
      (await g.admin.patch('song_versions', two['id'], {
        'is_default': true,
      })).expectStatus(200);
      expect(await defaults(), [two['id']]);
      // The one that lost it has a new revision, so devices learn it.
      expect(
        (await stored(three['id']))['revision'],
        greaterThan(three['revision'] as int),
      );
    });

    test('is chosen by the leaders, in a band by everyone', () async {
      await add();
      final two = await add();
      final r = await g.member.patch('song_versions', two['id'], {
        'is_default': true,
      });
      r.expectStatus(403);
      expect(r.field('data.edit_policy.code'), 'leaders_only');
      (await g.admin.patch('bands', g.id, {
        'version_policy': 'all',
      })).expectStatus(200);
      (await g.member.patch('song_versions', two['id'], {
        'is_default': true,
      })).expectStatus(200);
      expect(await defaults(), [two['id']]);
    });

    test('can be a locked one', () async {
      await add();
      final two = await add();
      (await g.admin.patch('song_versions', two['id'], {
        'edit_policy': 'locked',
      })).expectStatus(200);
      (await g.admin.patch('song_versions', two['id'], {
        'is_default': true,
      })).expectStatus(200);
      expect(await defaults(), [two['id']]);
    });

    test('ends with its deletion', () async {
      final one = await add();
      (await g.admin.patch('song_versions', one['id'], {
        'deleted': true,
      })).expectStatus(200);
      expect(await defaults(), isEmpty);
    });
  });

  group('history', () {
    test(
      'keeps the last 20 states with author; restoring is a change',
      () async {
        final v = await version('all', data: {'notes': 'first'});
        var revision = v['revision'];
        for (var i = 1; i <= 24; i++) {
          final r = await (i.isEven ? f.admin : f.member).patch(
            'song_versions',
            v['id'],
            {'tempo': i, 'revision': revision},
          );
          r.expectStatus(200);
          revision = r.json['revision'];
        }
        final list = await f.member.list(
          'song_version_history',
          filter: 'version = "${v['id']}"',
        );
        expect(list, hasLength(20));
        expect((list.last['data'] as Map)['tempo'], 24);
        expect((list.last['data'] as Map)['notes'], 'first');
        expect(list.last['changed_by'], f.admin.id);
        expect((list.first['data'] as Map)['tempo'], 5);

        final old = (list.first['data'] as Map).cast<String, dynamic>();
        (await f.member.patch('song_versions', v['id'], {
          ...old,
          'revision': revision,
        })).expectStatus(200);
        expect((await stored(v['id']))['tempo'], 5);
        // Not for other groups, and nobody writes it.
        for (final user in [roles['leader of another group']!, f.outsider]) {
          expect(
            await user.list(
              'song_version_history',
              filter: 'version = "${v['id']}"',
            ),
            isEmpty,
          );
        }
        expect(
          (await f.admin.patch('song_version_history', list.last['id'], {
            'data': <String, dynamic>{},
          })).status,
          isNot(200),
        );
        expect(
          (await f.admin.post('song_version_history', {
            'version': v['id'],
            'revision': 1,
            'data': <String, dynamic>{},
          })).status,
          isNot(200),
        );
      },
    );

    test('policy and default are no states of the content', () async {
      final v = await version('all');
      (await f.admin.patch('song_versions', v['id'], {
        'edit_policy': 'leaders',
      })).expectStatus(200);
      expect(
        await f.member.list(
          'song_version_history',
          filter: 'version = "${v['id']}"',
        ),
        hasLength(1),
      );
    });
  });

  group('withdrawing the song', () {
    test('takes the versions of this group, not of the other', () async {
      final s = await f.admin.post('songs', {
        'id': uuid(),
        'organization': f.orgId,
        'title': 'Song',
        'share_groups': [f.id, band],
      });
      final id = s.json['id'];
      final both = await pb.signUp('Both');
      await BandFixture.addMember(pb, f.id, both);
      await BandFixture.addMember(pb, band, both);
      final ids = <String, String>{};
      for (final g in [f.id, band]) {
        final r = await f.admin.post('song_versions', {
          'id': uuid(),
          'band': g,
          'song': id,
          'name': 'V',
        });
        r.expectStatus(200);
        ids[g] = r.json['id'] as String;
      }
      Future<bool> sees(User u, String g) async =>
          (await u.view('song_versions', ids[g]!)).status == 200;
      expect(await sees(both, f.id), isTrue);
      expect(await sees(both, band), isTrue);
      expect(await sees(f.member, band), isFalse);
      final share = (await f.admin.list(
        'song_shares',
        filter: 'song = "$id" && band = "${f.id}"',
      )).single;
      (await f.admin.patch('song_shares', share['id'], {
        'deleted': true,
      })).expectStatus(200);
      expect(await sees(both, f.id), isFalse);
      expect(await sees(both, band), isTrue);
      expect(
        (await both.list(
          'song_version_history',
        )).any((h) => h['version'] == ids[f.id]),
        isFalse,
      );
    });

    test('purging the song clears its versions and their history', () async {
      final s = await f.createSong(f.admin);
      final v = await f.admin.post('song_versions', {
        'id': uuid(),
        'band': f.id,
        'song': s['id'],
        'name': 'V',
        'chordpro': 'secret text',
      });
      (await f.admin.patch('songs', s['id'], {
        'deleted': true,
        'purged': true,
        'revision': s['revision'],
      })).expectStatus(200);
      final now = await stored(v.json['id']);
      expect(now['deleted'], isTrue);
      expect(now['purged'], isTrue);
      expect(now['chordpro'], '');
      expect(
        await pb.superuser.list(
          'song_version_history',
          filter: 'version = "${v.json['id']}"',
        ),
        isEmpty,
      );
    });
  });

  group('own notes', () {
    final xml = File('test/data/choral.musicxml').readAsBytesSync();

    Future<Response> upload(
      User user,
      Object? versionId, {
      List<int>? bytes,
      String? song,
    }) => user.postMultipart(
      'version_files',
      {
        'id': uuid(),
        'organization': f.orgId,
        'song': song ?? songId,
        'version': versionId as String,
      },
      fileField: 'file',
      bytes: bytes ?? xml,
      filename: 'v.musicxml',
      contentType: 'text/xml',
    );

    test('are uploaded by editors, read by the group byte for byte', () async {
      final v = await version('leaders');
      expect((await upload(f.member, v['id'])).status, 403);
      expect((await upload(f.outsider, v['id'])).status, 400);
      final r = await upload(f.admin, v['id']);
      r.expectStatus(200);
      expect(r.json['size_bytes'], xml.length);
      (await f.admin.patch('song_versions', v['id'], {
        'score_file': r.json['id'],
        'revision': v['revision'],
      })).expectStatus(200);
      Future<Response> download(User user) async {
        final t = await user.send('POST', '/api/files/token');
        return user.send(
          'GET',
          '/api/files/version_files/${r.json['id']}/${r.json['file']}'
              '?token=${t.json['token']}',
        );
      }

      final got = await download(f.member);
      got.expectStatus(200);
      expect(got.raw.bodyBytes, xml);
      expect((await download(roles['leader of another group']!)).status, 404);
      expect((await download(f.outsider)).status, 404);
      // Fixed after the upload.
      expect(
        (await f.admin.patch('version_files', r.json['id'], {
          'sha256': 'a' * 64,
        })).status,
        isNot(200),
      );
    });

    test('must be MusicXML and belong to the version', () async {
      final v = await version('all');
      final w = await version('all');
      for (final bad in ['%PDF-1.4\n%%EOF', '<?xml version="1.0"?><a/>', 'x']) {
        expect(
          (await upload(f.admin, v['id'], bytes: utf8.encode(bad))).status,
          400,
        );
      }
      final file = await upload(f.admin, v['id']);
      file.expectStatus(200);
      final r = await f.admin.patch('song_versions', w['id'], {
        'score_file': file.json['id'],
        'revision': w['revision'],
      });
      expect(r.status, 400);
      expect((await stored(w['id']))['score_file'], '');
      final locked = await version('locked');
      expect((await upload(f.admin, locked['id'])).status, 403);
    });

    test('count toward the storage of the organization', () async {
      final limited = await PocketBase.start();
      addTearDown(limited.stop);
      final g = await BandFixture.create(limited);
      final s = await g.createSong(g.admin);
      final v = await g.admin.post('song_versions', {
        'id': uuid(),
        'band': g.id,
        'song': s['id'],
        'name': 'V',
      });
      // The operator's limit for this organization; not the admin's.
      final path = '/api/ssc/organizations/${g.orgId}/storage';
      expect(
        (await g.admin.patch('organizations', g.orgId, {
          'storage_limit_mb': 5000,
        })).status,
        404,
      );
      (await limited.superuser.patch('organizations', g.orgId, {
        'storage_limit_mb': 1,
      })).expectStatus(200);
      expect(
        (await g.admin.send('GET', path)).json['limit_bytes'],
        1024 * 1024,
      );
      final big = utf8.encode(
        '<?xml version="1.0"?><score-partwise><!--${'x' * 700000}--></score-partwise>',
      );
      Future<Response> up() => g.admin.postMultipart(
        'version_files',
        {
          'id': uuid(),
          'organization': g.orgId,
          'song': s['id'] as String,
          'version': v.json['id'] as String,
        },
        fileField: 'file',
        bytes: big,
        filename: 'v.xml',
        contentType: 'text/xml',
      );
      (await up()).expectStatus(200);
      final second = await up();
      expect(second.status, 400);
      expect(second.field('data.file.code'), 'storage_limit_reached');
      expect((await g.admin.send('GET', path)).json['used_bytes'], big.length);
    });
  });

  test(
    'leaders delete a version for good, after that nothing is left',
    () async {
      final v = await version('leaders', data: {'chordpro': 'text'});
      for (final (user, status) in [(f.member, 403), (f.admin, 200)]) {
        final r = await user.patch('song_versions', v['id'], {
          'deleted': true,
          'purged': true,
        });
        expect(r.status, status, reason: '$r');
      }
      final now = await stored(v['id']);
      expect(now['purged'], isTrue);
      expect(now['chordpro'], '');
      expect(
        await pb.superuser.list(
          'song_version_history',
          filter: 'version = "${v['id']}"',
        ),
        isEmpty,
      );
      // A purged one does not come back.
      expect(
        (await f.admin.patch('song_versions', v['id'], {
          'deleted': false,
        })).status,
        400,
      );
    },
  );

  group('a version made for a set', () {
    const editors = {'org admin', 'leader', 'planner'};

    Future<Map<String, dynamic>> inSet() async {
      final r = await post(
        roles['planner']!,
        data: {'in_set': true, 'capo': 2, 'edit_policy': 'all'},
      );
      r.expectStatus(200);
      return r.json;
    }

    for (final role in [
      'org admin',
      'leader',
      'planner',
      'librarian',
      'member',
      'leader of another group',
      'outsider',
    ]) {
      final may = editors.contains(role);
      test('$role ${may ? 'makes, changes and deletes' : 'only reads'} '
          'it', () async {
        final made = await post(roles[role]!, data: {'in_set': true});
        expect(made.status, may ? 200 : anyOf(400, 403), reason: '$made');
        final v = await inSet();
        final changed = await roles[role]!.patch('song_versions', v['id'], {
          'capo': 3,
          'transpose': 2,
          'revision': v['revision'],
        });
        expect(changed.status, may ? 200 : anyOf(403, 404));
        expect((await stored(v['id']))['capo'], may ? 3 : 2);
        final gone = await roles[role]!.patch('song_versions', v['id'], {
          'deleted': true,
        });
        expect(gone.status, may ? 200 : anyOf(403, 404));
      });
    }

    test('is never the default, and does not keep others from it', () async {
      final g = await BandFixture.create(pb);
      final song = (await g.createSong(g.admin))['id'];
      Future<Map<String, dynamic>> add(Map<String, dynamic> data) async {
        final r = await g.admin.post('song_versions', {
          'id': uuid(),
          'band': g.id,
          'song': song,
          'name': 'V',
          ...data,
        });
        r.expectStatus(200);
        return r.json;
      }

      final set = await add({'in_set': true, 'is_default': true});
      expect(set['is_default'], isFalse);
      (await g.admin.patch('song_versions', set['id'], {
        'is_default': true,
      })).expectStatus(200);
      expect((await stored(set['id']))['is_default'], isFalse);
      expect((await add({}))['is_default'], isTrue);
    });

    test('stays one, and another version does not become one', () async {
      final v = await inSet();
      expect(v['edit_policy'], 'leaders');
      final other = await version('leaders');
      for (final (id, to) in [(v['id'], false), (other['id'], true)]) {
        await f.admin.patch('song_versions', id, {'in_set': to});
        expect((await stored(id))['in_set'], !to);
      }
      // So a planner does not get at the group's other versions this way.
      (await roles['planner']!.patch('song_versions', other['id'], {
        'in_set': true,
        'tempo': 90,
        'revision': other['revision'],
      })).expectStatus(403);
    });

    test('keeps the capo in its history', () async {
      final v = await inSet();
      final h = await pb.superuser.list(
        'song_version_history',
        filter: 'version = "${v['id']}"',
      );
      expect((h.single['data'] as Map)['capo'], 2);
      final wrong = await post(f.admin, data: {'capo': 12});
      wrong.expectStatus(400);
    });
  });

  test('nobody moves a version to another group or song', () async {
    final v = await version('all');
    for (final change in [
      {'band': band},
      {'song': uuid()},
      {'created_by': f.member.id},
    ]) {
      expect(
        (await f.admin.patch('song_versions', v['id'], change)).status,
        anyOf(400, 404),
      );
    }
    final now = await stored(v['id']);
    expect(now['band'], f.id);
    expect(now['created_by'], f.admin.id);
  });
}
