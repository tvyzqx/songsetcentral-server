import 'dart:convert';

import 'package:setding_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

final _pdf = utf8.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
);

/// Permission matrix through the API (AGENTS.md "Permissions on the server",
/// issue #632, ADR-0023): every role calls the API directly for the actions
/// the app does not let it do. The server must refuse each call, and nothing
/// may change on the server. A few allowed calls at the end show that the
/// refusals come from the rules, not from a broken setup.
///
/// Add a row here for every new restricted action, field, rule, hook or route.
void main() {
  late PocketBase pb;

  // Organization `f` with its band; `g` is another organization.
  late BandFixture f;
  late BandFixture g;
  late User orgAdmin; // organization admin and leader of the band
  late User leader; // band leader, no organization admin
  late User planner;
  late User member;
  late User librarian; // librarian, in no band
  late User outsider; // signed in, in no organization of `f`
  late User
  substitute; // in the organization and the lineup of `setId`, in no band (ADR-0061)
  late Map<String, dynamic> song; // created by the organization admin
  late Map<String, dynamic> leaderSong;
  late String secondBand; // another band of `f`, without the leader
  late String deletedBand; // a band of `f` the organization admin deleted
  // A closed organization (ADR-0044) with its leader and a song.
  late BandFixture closed;
  late User closedLeader;
  late String closedSong;
  late String setId;
  late String deletedLeaderSong; // the leader's own song, deleted
  late String deletedSet; // a set of `f`, deleted
  late String inviteId;
  late String memberMembership;
  late String memberOrgMembership;
  late String adminOrgMembership;
  late String contactId; // a contact of `f` without an account (ADR-0064)
  late String foreignContact; // a contact of `g`
  late String deletedAttachment; // a PDF of the leader's song, deleted
  late String personalPdf; // the member's personal PDF (ADR-0083)

  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    g = await BandFixture.create(pb);
    orgAdmin = f.admin;
    member = f.member;
    outsider = f.outsider;
    leader = await f.addLeader();
    planner = await f.addPlanner();
    librarian = await pb.signUp('Librarian');
    await BandFixture.addOrgMember(pb, f.orgId, librarian, role: 'librarian');
    song = await f.createSong(orgAdmin);
    leaderSong = await f.createSong(leader, title: 'Leader song');
    final band = await orgAdmin.post('bands', {
      'name': 'Second',
      'organization': f.orgId,
    });
    band.expectStatus(200);
    secondBand = band.json['id'] as String;
    final third = await orgAdmin.post('bands', {
      'name': 'Deleted',
      'organization': f.orgId,
    });
    third.expectStatus(200);
    deletedBand = third.json['id'] as String;
    await BandFixture.addMember(pb, deletedBand, leader, role: 'admin');
    (await orgAdmin.delete('bands', deletedBand)).expectStatus(204);
    closed = await BandFixture.create(pb);
    closedLeader = await closed.addLeader();
    closedSong = (await closed.createSong(closed.admin))['id'] as String;
    (await closed.admin.delete(
      'organizations',
      closed.orgId,
    )).expectStatus(204);
    final set = await leader.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Set',
      'items': <dynamic>[],
    });
    set.expectStatus(200);
    setId = set.json['id'] as String;
    substitute = await pb.signUp('Substitute');
    await BandFixture.addOrgMember(pb, f.orgId, substitute);
    (await leader.patch('setlists', setId, {
      'lineup': [member.id, substitute.id],
      'lineup_custom': true,
    })).expectStatus(200);
    deletedLeaderSong =
        (await f.createSong(leader, title: 'Deleted'))['id'] as String;
    (await pb.superuser.patch('songs', deletedLeaderSong, {
      'deleted': true,
    })).expectStatus(200);
    final gone = await leader.post('setlists', {
      'id': uuid(),
      'band': f.id,
      'name': 'Gone',
      'items': <dynamic>[],
    });
    gone.expectStatus(200);
    deletedSet = gone.json['id'] as String;
    (await leader.patch('setlists', deletedSet, {
      'deleted': true,
    })).expectStatus(200);
    final invite = await leader.send(
      'POST',
      '/api/setding/invites',
      body: {'organization': f.orgId, 'band': f.id},
    );
    invite.expectStatus(200);
    inviteId = invite.json['id'] as String;
    memberMembership = (await f.membershipOf(member))['id'] as String;
    memberOrgMembership =
        (await pb.superuser.list(
              'org_memberships',
              filter: 'organization = "${f.orgId}" && user = "${member.id}"',
            )).single['id']
            as String;
    final contact = await planner.post('contacts', {
      'id': uuid(),
      'organization': f.orgId,
      'first_name': 'Guest',
      'email': 'guest@setding.test',
    });
    contact.expectStatus(200);
    contactId = contact.json['id'] as String;
    final foreign = await g.admin.post('contacts', {
      'id': uuid(),
      'organization': g.orgId,
      'first_name': 'Foreign',
    });
    foreign.expectStatus(200);
    foreignContact = foreign.json['id'] as String;
    adminOrgMembership =
        (await pb.superuser.list(
              'org_memberships',
              filter: 'organization = "${f.orgId}" && user = "${orgAdmin.id}"',
            )).single['id']
            as String;
    final attachment = await leader.postMultipart(
      'attachments',
      {
        'id': uuid(),
        'organization': f.orgId,
        'song': leaderSong['id'] as String,
        'name': 'Score',
      },
      fileField: 'file',
      bytes: _pdf,
      filename: 'score.pdf',
      contentType: 'application/pdf',
    );
    attachment.expectStatus(200);
    deletedAttachment = attachment.json['id'] as String;
    (await orgAdmin.patch('attachments', deletedAttachment, {
      'deleted': true,
    })).expectStatus(200);
    final personal = await member.postMultipart(
      'personal_attachments',
      {
        'id': uuid(),
        'user': member.id,
        'organization': f.orgId,
        'song': song['id'],
        'name': 'My part',
        'pages': '1',
      },
      fileField: 'file',
      bytes: _pdf,
      filename: 'mine.pdf',
      contentType: 'application/pdf',
    );
    personal.expectStatus(200);
    personalPdf = personal.json['id'] as String;
  });
  tearDownAll(() => pb.stop());

  Future<dynamic> field(String collection, String id, String name) async =>
      (await pb.superuser.view(collection, id)).json[name];

  /// The call must be refused and [name] of the record must keep its value.
  void refused(
    String description,
    Future<Response> Function() call, {
    (String, String Function(), String)? unchanged,
  }) {
    test(description, () async {
      dynamic before;
      if (unchanged != null) {
        before = await field(unchanged.$1, unchanged.$2(), unchanged.$3);
      }
      final r = await call();
      expect(r.status, greaterThanOrEqualTo(400), reason: '${r.json}');
      if (unchanged != null) {
        expect(
          await field(unchanged.$1, unchanged.$2(), unchanged.$3),
          before,
          reason: '${unchanged.$1}.${unchanged.$3} changed',
        );
      }
    });
  }

  Map<String, dynamic> newSet(String band) => {
    'id': uuid(),
    'band': band,
    'name': 'S',
    'items': <dynamic>[],
  };

  Map<String, dynamic> newSong(String org) => {
    'id': uuid(),
    'organization': org,
    'title': 'T',
    'chordpro': '{title: T}',
  };

  group('bands and organizations', () {
    for (final (who, user) in [
      ('member', () => member),
      ('set planner', () => planner),
      ('librarian', () => librarian),
      ('admin of another organization', () => g.admin),
    ]) {
      refused(
        '$who renames the band',
        () => user().patch('bands', f.id, {'name': 'x'}),
        unchanged: ('bands', () => f.id, 'name'),
      );
    }
    // The threshold for songs not played for a while (ADR-0046): band
    // leaders, set planners and organization admins only.
    for (final (who, user) in [
      ('member', () => member),
      ('librarian', () => librarian),
      ('admin of another organization', () => g.admin),
    ]) {
      refused(
        '$who changes when songs count as not played for a while',
        () => user().patch('bands', f.id, {'stale_after_months': 3}),
        unchanged: ('bands', () => f.id, 'stale_after_months'),
      );
    }
    refused(
      'set planner renames the band along with the threshold (ADR-0046)',
      () =>
          planner.patch('bands', f.id, {'name': 'x', 'stale_after_months': 3}),
      unchanged: ('bands', () => f.id, 'name'),
    );
    refused(
      'set planner changes the threshold of a deleted band',
      () => planner.patch('bands', deletedBand, {'stale_after_months': 3}),
      unchanged: ('bands', () => deletedBand, 'stale_after_months'),
    );
    refused(
      'leader moves the band to another organization',
      () => leader.patch('bands', f.id, {'organization': g.orgId}),
      unchanged: ('bands', () => f.id, 'organization'),
    );
    refused(
      'leader deletes the band (#627)',
      () => leader.patch('bands', f.id, {'deleted': true}),
      unchanged: ('bands', () => f.id, 'deleted'),
    );
    refused(
      'organization admin deletes the band (#627)',
      () => orgAdmin.patch('bands', f.id, {'deleted': true}),
      unchanged: ('bands', () => f.id, 'deleted'),
    );
    // Deleting bands is DELETE by organization admins (ADR-0044).
    for (final (who, user) in [
      ('leader', () => leader),
      ('set planner', () => planner),
      ('member', () => member),
      ('librarian', () => librarian),
      ('admin of another organization', () => g.admin),
    ]) {
      refused(
        '$who deletes the band with DELETE (ADR-0044)',
        () => user().delete('bands', f.id),
        unchanged: ('bands', () => f.id, 'deleted'),
      );
      refused(
        '$who restores a deleted band (ADR-0044)',
        () => user().patch('bands', deletedBand, {'deleted': false}),
        unchanged: ('bands', () => deletedBand, 'deleted'),
      );
    }
    refused(
      'organization admin renames a deleted band',
      () => orgAdmin.patch('bands', deletedBand, {'name': 'x'}),
      unchanged: ('bands', () => deletedBand, 'name'),
    );
    // Closing an organization is DELETE by its admins (ADR-0044).
    for (final (who, user) in [
      ('leader', () => leader),
      ('set planner', () => planner),
      ('member', () => member),
      ('librarian', () => librarian),
      ('admin of another organization', () => g.admin),
    ]) {
      refused(
        '$who closes the organization (ADR-0044)',
        () => user().delete('organizations', f.orgId),
        unchanged: ('organizations', () => f.orgId, 'deleted'),
      );
    }
    for (final (who, user) in [
      ('leader', () => closedLeader),
      ('member', () => closed.member),
      ('admin of another organization', () => orgAdmin),
    ]) {
      refused(
        '$who restores a closed organization (ADR-0044)',
        () => user().patch('organizations', closed.orgId, {'deleted': false}),
        unchanged: ('organizations', () => closed.orgId, 'deleted'),
      );
    }
    refused(
      'organization admin closes the organization by PATCH (#627)',
      () => orgAdmin.patch('organizations', f.orgId, {'deleted': true}),
      unchanged: ('organizations', () => f.orgId, 'deleted'),
    );
    refused(
      'member of a closed organization reads its songs (ADR-0044)',
      () => closed.member.view('songs', closedSong),
    );
    refused(
      'leader of a closed organization reads its band (ADR-0044)',
      () => closedLeader.view('bands', closed.id),
    );
    refused(
      'admin of a closed organization creates a song in it (ADR-0044)',
      () => closed.admin.post('songs', newSong(closed.orgId)),
    );
    refused(
      'admin of a closed organization renames it (ADR-0044)',
      () => closed.admin.patch('organizations', closed.orgId, {'name': 'x'}),
      unchanged: ('organizations', () => closed.orgId, 'name'),
    );
    refused(
      'admin of a closed organization invites people (ADR-0044)',
      () => closed.admin.send(
        'POST',
        '/api/setding/invites',
        body: {'organization': closed.orgId},
      ),
    );
    refused(
      'leader purges their own deleted song (#866)',
      () async => leader.patch('songs', deletedLeaderSong, {
        'deleted': true,
        'purged': true,
        'revision': await field('songs', deletedLeaderSong, 'revision'),
      }),
      unchanged: ('songs', () => deletedLeaderSong, 'purged'),
    );
    for (final (who, user) in [
      ('member', () => member),
      ('librarian', () => librarian),
    ]) {
      refused(
        '$who purges a deleted set (#866)',
        () => user().patch('setlists', deletedSet, {
          'deleted': true,
          'purged': true,
        }),
        unchanged: ('setlists', () => deletedSet, 'purged'),
      );
    }
    refused(
      'organization admin sets the trash fields of a band',
      () => orgAdmin.patch('bands', deletedBand, {
        'deleted': false,
        'purged': true,
      }),
      unchanged: ('bands', () => deletedBand, 'deleted'),
    );
    refused(
      'leader renames the organization',
      () => leader.patch('organizations', f.orgId, {'name': 'x'}),
      unchanged: ('organizations', () => f.orgId, 'name'),
    );
    refused(
      'organization admin deletes the organization (#627)',
      () => orgAdmin.patch('organizations', f.orgId, {'deleted': true}),
      unchanged: ('organizations', () => f.orgId, 'deleted'),
    );
    refused(
      'member creates a band in the organization',
      () => member.post('bands', {'name': 'B', 'organization': f.orgId}),
    );
    refused(
      'leader creates a band in the organization',
      () => leader.post('bands', {'name': 'B', 'organization': f.orgId}),
    );
  });

  group('sets and arrangements', () {
    refused(
      'organization admin creates a set in a deleted band (ADR-0044)',
      () => orgAdmin.post('setlists', newSet(deletedBand)),
    );
    refused(
      'leader of a deleted band creates an arrangement in it (ADR-0044)',
      () => leader.post('arrangements', {
        'id': uuid(),
        'band': deletedBand,
        'song': song['id'],
        'transpose': 1,
      }),
    );
    refused(
      'member creates a set',
      () => member.post('setlists', newSet(f.id)),
    );
    refused(
      'librarian creates a set',
      () => librarian.post('setlists', newSet(f.id)),
    );
    refused(
      'admin of another organization creates a set in the band',
      () => g.admin.post('setlists', newSet(f.id)),
    );
    refused(
      'leader creates a set in a band they do not lead',
      () => leader.post('setlists', newSet(secondBand)),
    );
    refused(
      'member edits a set',
      () => member.patch('setlists', setId, {'name': 'm'}),
      unchanged: ('setlists', () => setId, 'name'),
    );
    refused(
      'member deletes a set',
      () => member.patch('setlists', setId, {'deleted': true}),
      unchanged: ('setlists', () => setId, 'deleted'),
    );
    refused(
      'leader moves a set to another band',
      () => leader.patch('setlists', setId, {'band': secondBand}),
      unchanged: ('setlists', () => setId, 'band'),
    );
    refused(
      'leader hard-deletes a set',
      () => leader.delete('setlists', setId),
      unchanged: ('setlists', () => setId, 'deleted'),
    );
    // Lineup per set and substitutes (ADR-0061).
    for (final (who, user) in [
      ('member', () => member),
      ('librarian', () => librarian),
      ('substitute', () => substitute),
      ('admin of another organization', () => g.admin),
    ]) {
      refused(
        '$who changes the lineup of a set',
        () => user().patch('setlists', setId, {
          'lineup': [user().id],
          'lineup_custom': true,
        }),
        unchanged: ('setlists', () => setId, 'lineup'),
      );
      refused(
        '$who gets the mail addresses of a set\'s lineup',
        () => user().send('GET', '/api/setding/lineup/$setId/emails'),
      );
    }
    refused(
      'leader puts somebody outside the organization in a lineup',
      () => leader.patch('setlists', setId, {
        'lineup': [member.id, substitute.id, outsider.id],
        'lineup_custom': true,
      }),
      unchanged: ('setlists', () => setId, 'lineup'),
    );
    refused(
      'substitute edits the set they are in the lineup of',
      () => substitute.patch('setlists', setId, {'name': 's'}),
      unchanged: ('setlists', () => setId, 'name'),
    );
    refused(
      'substitute reads the set through the records API',
      () => substitute.view('setlists', setId),
    );
    refused(
      'substitute creates a band arrangement',
      () => substitute.post('arrangements', {
        'id': uuid(),
        'band': f.id,
        'song': song['id'],
        'transpose': 1,
      }),
    );
    refused(
      'member creates a band arrangement',
      () => member.post('arrangements', {
        'id': uuid(),
        'band': f.id,
        'song': song['id'],
        'transpose': 2,
      }),
    );
    refused(
      'leader creates an arrangement for a song of another organization',
      () async {
        final other = await g.createSong(g.admin);
        return leader.post('arrangements', {
          'id': uuid(),
          'band': f.id,
          'song': other['id'],
          'transpose': 2,
        });
      },
    );
  });

  // People without an account (ADR-0064).
  group('contacts', () {
    Map<String, dynamic> newContact(String org) => {
      'id': uuid(),
      'organization': org,
      'first_name': 'X',
    };
    for (final (who, user) in [
      ('member', () => member),
      ('librarian', () => librarian),
      ('substitute', () => substitute),
      ('outsider', () => outsider),
      ('admin of another organization', () => g.admin),
    ]) {
      refused(
        '$who creates a contact',
        () => user().post('contacts', newContact(f.orgId)),
      );
      refused(
        '$who edits a contact',
        () => user().patch('contacts', contactId, {'first_name': 'X'}),
        unchanged: ('contacts', () => contactId, 'first_name'),
      );
    }
    refused(
      'outsider reads a contact',
      () => outsider.view('contacts', contactId),
    );
    for (final (who, user) in [
      ('leader', () => leader),
      ('planner', () => planner),
    ]) {
      refused(
        '$who deletes a contact',
        () => user().patch('contacts', contactId, {'deleted': true}),
        unchanged: ('contacts', () => contactId, 'deleted'),
      );
    }
    refused(
      'organization admin hard-deletes a contact',
      () => orgAdmin.delete('contacts', contactId),
      unchanged: ('contacts', () => contactId, 'deleted'),
    );
    refused(
      'leader moves a contact to another organization',
      () => leader.patch('contacts', contactId, {'organization': g.orgId}),
      unchanged: ('contacts', () => contactId, 'organization'),
    );
    refused(
      'leader links a contact to an account',
      () => leader.patch('contacts', contactId, {'linked_user': member.id}),
      unchanged: ('contacts', () => contactId, 'linked_user'),
    );
    refused(
      'leader puts a contact of another organization in a lineup',
      () => leader.patch('setlists', setId, {
        'lineup_contacts': [foreignContact],
        'lineup_custom': true,
      }),
      unchanged: ('setlists', () => setId, 'lineup_contacts'),
    );
    refused(
      'member puts a contact in a lineup',
      () => member.patch('setlists', setId, {
        'lineup_contacts': [contactId],
        'lineup_custom': true,
      }),
      unchanged: ('setlists', () => setId, 'lineup_contacts'),
    );
    for (final (who, user) in [
      ('planner', () => planner),
      ('member', () => member),
    ]) {
      refused(
        '$who invites a contact',
        () => user().send(
          'POST',
          '/api/setding/invites',
          body: {'organization': f.orgId, 'band': f.id, 'contact': contactId},
        ),
      );
    }
    refused(
      'organization admin invites a contact of another organization',
      () => orgAdmin.send(
        'POST',
        '/api/setding/invites',
        body: {'organization': f.orgId, 'contact': foreignContact},
      ),
    );
    test(
      'members and librarians do not see a contact\'s mail address',
      () async {
        for (final user in [member, librarian, substitute]) {
          final r = await user.view('contacts', contactId);
          r.expectStatus(200);
          expect(r.json.containsKey('email'), isFalse);
        }
      },
    );
  });

  group('songs and attachments', () {
    refused(
      'member creates a song',
      () => member.post('songs', newSong(f.orgId)),
    );
    refused(
      'set planner creates a song',
      () => planner.post('songs', newSong(f.orgId)),
    );
    refused(
      'admin of another organization creates a song in the library',
      () => g.admin.post('songs', newSong(f.orgId)),
    );
    refused(
      'member edits a song',
      () => member.patch('songs', song['id'] as String, {
        'title': 'm',
        'revision': song['revision'],
      }),
      unchanged: ('songs', () => song['id'] as String, 'title'),
    );
    refused(
      'leader edits a song somebody else created',
      () => leader.patch('songs', song['id'] as String, {
        'title': 'l',
        'revision': song['revision'],
      }),
      unchanged: ('songs', () => song['id'] as String, 'title'),
    );
    refused(
      'leader deletes their own song',
      () => leader.patch('songs', leaderSong['id'] as String, {
        'deleted': true,
        'revision': leaderSong['revision'],
      }),
      unchanged: ('songs', () => leaderSong['id'] as String, 'deleted'),
    );
    refused(
      'admin of another organization edits a song',
      () => g.admin.patch('songs', song['id'] as String, {
        'title': 'g',
        'revision': song['revision'],
      }),
      unchanged: ('songs', () => song['id'] as String, 'title'),
    );
    refused(
      'librarian moves a song to another organization',
      () => librarian.patch('songs', song['id'] as String, {
        'organization': g.orgId,
        'revision': song['revision'],
      }),
      unchanged: ('songs', () => song['id'] as String, 'organization'),
    );
    // Language versions (ADR-0053): linking and the language need the
    // right to edit the song, without a base revision.
    refused(
      'member links a song to a language version group',
      () => member.patch('songs', song['id'] as String, {'work_id': uuid()}),
      unchanged: ('songs', () => song['id'] as String, 'work_id'),
    );
    refused(
      'set planner sets the language of a song',
      () => planner.patch('songs', song['id'] as String, {'language': 'en'}),
      unchanged: ('songs', () => song['id'] as String, 'language'),
    );
    refused(
      'leader links a song somebody else created',
      () => leader.patch('songs', song['id'] as String, {'work_id': uuid()}),
      unchanged: ('songs', () => song['id'] as String, 'work_id'),
    );
    refused(
      'admin of another organization links a song',
      () => g.admin.patch('songs', song['id'] as String, {'work_id': uuid()}),
      unchanged: ('songs', () => song['id'] as String, 'work_id'),
    );
    // Other versions (ADR-0077): the label is a link field like the group.
    refused(
      'member sets the version label of a song',
      () => member.patch('songs', song['id'] as String, {
        'version_label': 'Acoustic',
      }),
      unchanged: ('songs', () => song['id'] as String, 'version_label'),
    );
    refused(
      'set planner sets the version label of a song',
      () => planner.patch('songs', song['id'] as String, {
        'version_label': 'Acoustic',
      }),
      unchanged: ('songs', () => song['id'] as String, 'version_label'),
    );
    refused(
      'leader sets the version label of a song somebody else created',
      () => leader.patch('songs', song['id'] as String, {
        'version_label': 'Acoustic',
      }),
      unchanged: ('songs', () => song['id'] as String, 'version_label'),
    );
    refused(
      'admin of another organization sets the version label of a song',
      () => g.admin.patch('songs', song['id'] as String, {
        'version_label': 'Acoustic',
      }),
      unchanged: ('songs', () => song['id'] as String, 'version_label'),
    );
    refused(
      'librarian forges the content revision of a song',
      () => librarian.patch('songs', song['id'] as String, {
        'content_revision': 0,
        'work_id': uuid(),
      }),
      unchanged: ('songs', () => song['id'] as String, 'work_id'),
    );
    refused(
      'member hard-deletes a song',
      () => member.delete('songs', song['id'] as String),
      unchanged: ('songs', () => song['id'] as String, 'deleted'),
    );

    // Storage limit (ADR-0070): purging a single attachment is for those
    // who may delete it; the usage is for those who may upload PDFs.
    for (final (name, user) in [
      ('leader', () => leader),
      ('member', () => member),
      ('set planner', () => planner),
      ('admin of another organization', () => g.admin),
    ]) {
      refused(
        '$name purges a deleted attachment',
        () => user().patch('attachments', deletedAttachment, {
          'deleted': true,
          'purged': true,
        }),
        unchanged: ('attachments', () => deletedAttachment, 'purged'),
      );
    }
    for (final (name, user, org) in [
      ('member', () => member, () => f.orgId),
      ('set planner', () => planner, () => f.orgId),
      ('substitute', () => substitute, () => f.orgId),
      ('outsider', () => outsider, () => f.orgId),
      ('admin of another organization', () => g.admin, () => f.orgId),
      (
        'leader of a closed organization',
        () => closedLeader,
        () => closed.orgId,
      ),
      ('guest', () => pb.guest, () => f.orgId),
    ]) {
      refused(
        '$name reads the storage usage of an organization',
        () => user().send('GET', '/api/setding/organizations/${org()}/storage'),
      );
    }

    // Names of the organization's people (ADR-0023, #1575): its admins.
    for (final (name, user, org, person) in [
      ('librarian', () => librarian, () => f.orgId, () => member.id),
      ('leader', () => leader, () => f.orgId, () => member.id),
      ('set planner', () => planner, () => f.orgId, () => member.id),
      ('member', () => member, () => f.orgId, () => planner.id),
      ('substitute', () => substitute, () => f.orgId, () => member.id),
      ('outsider', () => outsider, () => f.orgId, () => member.id),
      (
        'admin of another organization',
        () => g.admin,
        () => f.orgId,
        () => member.id,
      ),
      (
        'admin of another organization through their own',
        () => g.admin,
        () => g.orgId,
        () => member.id,
      ),
      (
        'admin of a closed organization',
        () => closed.admin,
        () => closed.orgId,
        () => closedLeader.id,
      ),
      ('guest', () => pb.guest, () => f.orgId, () => member.id),
    ]) {
      refused(
        '$name changes the name of a person of an organization',
        () => user().send(
          'POST',
          '/api/setding/organizations/${org()}/people/${person()}/name',
          body: {'first_name': 'Hacked', 'last_name': 'Hacked'},
        ),
        unchanged: ('users', person, 'name'),
      );
    }
    refused(
      'an organization admin changes the name of a person outside it',
      () => orgAdmin.send(
        'POST',
        '/api/setding/organizations/${f.orgId}/people/${outsider.id}/name',
        body: {'first_name': 'Hacked', 'last_name': 'Hacked'},
      ),
      unchanged: ('users', () => outsider.id, 'name'),
    );
    refused(
      'an organization admin changes the mail address of a person',
      () => orgAdmin.patch('users', member.id, {'email': 'x@setding.test'}),
      unchanged: ('users', () => member.id, 'email'),
    );

    test('the size of an attachment cannot be forged', () async {
      final before = await field(
        'attachments',
        deletedAttachment,
        'size_bytes',
      );
      expect(before, _pdf.length);
      (await orgAdmin.patch('attachments', deletedAttachment, {
        'size_bytes': 1,
      })).expectStatus(200);
      expect(
        await field('attachments', deletedAttachment, 'size_bytes'),
        before,
      );
    });

    test('server-maintained fields cannot be forged', () async {
      final r = await leader.post('songs', {
        ...newSong(f.orgId),
        'created_by': orgAdmin.id,
        'updated_by': orgAdmin.id,
        'revision': 999999999,
      });
      r.expectStatus(200);
      expect(r.json['created_by'], leader.id);
      expect(r.json['updated_by'], leader.id);
      expect(r.json['revision'], lessThan(999999999));
    });
  });

  // Song review status and mistake reports (ADR-0060, #987).
  group('song review and reports', () {
    late String memberReport; // open, by the member
    late String adminReport; // open, by the organization admin
    late String resolvedReport; // by the member, resolved
    late String otherSong; // a song of the other organization

    Map<String, dynamic> newReport(String org, String song) => {
      'id': uuid(),
      'song': song,
      'organization': org,
      'category': 'chords',
      'comment': 'c',
    };

    setUpAll(() async {
      otherSong = (await g.createSong(g.admin))['id'] as String;
      final a = await member.post(
        'song_reports',
        newReport(f.orgId, song['id'] as String),
      );
      a.expectStatus(200);
      memberReport = a.json['id'] as String;
      final b = await orgAdmin.post(
        'song_reports',
        newReport(f.orgId, song['id'] as String),
      );
      b.expectStatus(200);
      adminReport = b.json['id'] as String;
      final c = await member.post(
        'song_reports',
        newReport(f.orgId, song['id'] as String),
      );
      c.expectStatus(200);
      resolvedReport = c.json['id'] as String;
      (await librarian.patch('song_reports', resolvedReport, {
        'status': 'resolved',
      })).expectStatus(200);
    });

    refused(
      'member sets a song to review',
      () => member.patch('songs', song['id'] as String, {
        'review_state': 'to_review',
      }),
      unchanged: ('songs', () => song['id'] as String, 'review_state'),
    );
    refused(
      'set planner approves a song',
      () => planner.patch('songs', song['id'] as String, {
        'review_state': 'to_review',
        'review_reason': 'p',
      }),
      unchanged: ('songs', () => song['id'] as String, 'review_reason'),
    );
    refused(
      'leader sets a song somebody else created to review',
      () => leader.patch('songs', song['id'] as String, {
        'review_state': 'to_review',
      }),
      unchanged: ('songs', () => song['id'] as String, 'review_state'),
    );
    refused(
      'admin of another organization sets a song to review',
      () => g.admin.patch('songs', song['id'] as String, {
        'review_state': 'to_review',
      }),
      unchanged: ('songs', () => song['id'] as String, 'review_state'),
    );
    refused(
      'outsider reports a mistake',
      () => outsider.post(
        'song_reports',
        newReport(f.orgId, song['id'] as String),
      ),
    );
    refused(
      'admin of another organization reports a mistake',
      () => g.admin.post(
        'song_reports',
        newReport(f.orgId, song['id'] as String),
      ),
    );
    refused(
      'member reports a song of another organization',
      () => member.post('song_reports', newReport(f.orgId, otherSong)),
    );
    refused(
      'member reports in the name of somebody else',
      () => member.post('song_reports', {
        ...newReport(f.orgId, song['id'] as String),
        'author': orgAdmin.id,
      }),
    );
    refused(
      'member creates a report that is already resolved',
      () => member.post('song_reports', {
        ...newReport(f.orgId, song['id'] as String),
        'status': 'resolved',
        'resolution': 'r',
      }),
    );
    refused(
      'leader reports a mistake in a deleted song',
      () => leader.post('song_reports', newReport(f.orgId, deletedLeaderSong)),
    );
    refused(
      'leader of a closed organization reports a mistake',
      () => closedLeader.post(
        'song_reports',
        newReport(closed.orgId, closedSong),
      ),
    );
    refused(
      'member reads the report of somebody else',
      () => member.view('song_reports', adminReport),
    );
    refused(
      'member changes the report of somebody else',
      () => member.patch('song_reports', adminReport, {'comment': 'm'}),
      unchanged: ('song_reports', () => adminReport, 'comment'),
    );
    refused(
      'member resolves their own report',
      () => member.patch('song_reports', memberReport, {'status': 'resolved'}),
      unchanged: ('song_reports', () => memberReport, 'status'),
    );
    refused(
      'member answers their own report',
      () => member.patch('song_reports', memberReport, {'resolution': 'r'}),
      unchanged: ('song_reports', () => memberReport, 'resolution'),
    );
    refused(
      'member changes their report after it was resolved',
      () => member.patch('song_reports', resolvedReport, {'comment': 'm'}),
      unchanged: ('song_reports', () => resolvedReport, 'comment'),
    );
    refused(
      'set planner resolves a report',
      () => planner.patch('song_reports', memberReport, {'status': 'resolved'}),
      unchanged: ('song_reports', () => memberReport, 'status'),
    );
    refused(
      'leader resolves a report on a song somebody else created',
      () => leader.patch('song_reports', memberReport, {'status': 'resolved'}),
      unchanged: ('song_reports', () => memberReport, 'status'),
    );
    refused(
      'librarian withdraws the report of somebody else',
      () => librarian.patch('song_reports', memberReport, {
        'status': 'withdrawn',
      }),
      unchanged: ('song_reports', () => memberReport, 'status'),
    );
    refused(
      'librarian rewrites the comment of a report',
      () => librarian.patch('song_reports', memberReport, {'comment': 'l'}),
      unchanged: ('song_reports', () => memberReport, 'comment'),
    );
    refused(
      'admin of another organization resolves a report',
      () => g.admin.patch('song_reports', memberReport, {'status': 'resolved'}),
      unchanged: ('song_reports', () => memberReport, 'status'),
    );
    refused(
      'member moves their report to another song',
      () => member.patch('song_reports', memberReport, {
        'song': leaderSong['id'],
      }),
      unchanged: ('song_reports', () => memberReport, 'song'),
    );
    refused(
      'member hands their report to somebody else',
      () => member.patch('song_reports', memberReport, {'author': orgAdmin.id}),
      unchanged: ('song_reports', () => memberReport, 'author'),
    );
    refused(
      'librarian forges who resolved a report',
      () => librarian.patch('song_reports', memberReport, {
        'status': 'resolved',
        'resolved_by': orgAdmin.id,
      }),
      unchanged: ('song_reports', () => memberReport, 'resolved_by'),
    );
    refused(
      'member deletes their report',
      () => member.patch('song_reports', memberReport, {'deleted': true}),
      unchanged: ('song_reports', () => memberReport, 'deleted'),
    );
    refused(
      'librarian purges a report',
      () => librarian.patch('song_reports', memberReport, {'purged': true}),
      unchanged: ('song_reports', () => memberReport, 'purged'),
    );
    refused(
      'member hard-deletes their report',
      () => member.delete('song_reports', memberReport),
      unchanged: ('song_reports', () => memberReport, 'deleted'),
    );
  });

  group('memberships and roles', () {
    refused(
      'member promotes themselves in the band',
      () => member.patch('memberships', memberMembership, {'role': 'admin'}),
      unchanged: ('memberships', () => memberMembership, 'role'),
    );
    refused(
      'set planner changes a band role',
      () => planner.patch('memberships', memberMembership, {'role': 'planner'}),
      unchanged: ('memberships', () => memberMembership, 'role'),
    );
    refused(
      'member adds themselves to the band again as leader',
      () => member.post('memberships', {
        'user': member.id,
        'band': f.id,
        'role': 'admin',
      }),
    );
    refused(
      'member joins another band of the organization',
      () => member.post('memberships', {
        'user': member.id,
        'band': secondBand,
        'role': 'member',
      }),
    );
    refused(
      'leader adds themselves to a band they do not lead',
      () => leader.post('memberships', {
        'user': leader.id,
        'band': secondBand,
        'role': 'admin',
      }),
    );
    refused(
      'leader adds a person outside the organization',
      () => leader.post('memberships', {
        'user': outsider.id,
        'band': f.id,
        'role': 'member',
      }),
    );
    refused(
      'admin of another organization joins the band',
      () => g.admin.post('memberships', {
        'user': g.admin.id,
        'band': f.id,
        'role': 'admin',
      }),
    );
    refused(
      'leader moves a membership to another band',
      () => leader.patch('memberships', memberMembership, {'band': secondBand}),
      unchanged: ('memberships', () => memberMembership, 'band'),
    );
    for (final (who, user, role) in [
      ('member', () => member, 'admin'),
      ('leader', () => leader, 'librarian'),
      ('librarian', () => librarian, 'admin'),
    ]) {
      refused(
        '$who changes an organization role to $role',
        () => user().patch('org_memberships', memberOrgMembership, {
          'role': role,
        }),
        unchanged: ('org_memberships', () => memberOrgMembership, 'role'),
      );
    }
    refused(
      'a signed-in person joins the organization on their own',
      () => outsider.post('org_memberships', {
        'user': outsider.id,
        'organization': f.orgId,
        'role': 'member',
      }),
    );
    test('people who left cannot rejoin on their own', () async {
      final person = await pb.signUp('Leaves');
      final band = await BandFixture.addMember(pb, f.id, person);
      final org = (await pb.superuser.list(
        'org_memberships',
        filter: 'organization = "${f.orgId}" && user = "${person.id}"',
      )).single;
      final bandId = band['id'] as String;
      final orgId = org['id'] as String;
      (await person.patch('memberships', bandId, {
        'deleted': true,
      })).expectStatus(200);
      final again = await person.patch('memberships', bandId, {
        'deleted': false,
      });
      expect(again.status, greaterThanOrEqualTo(400));
      expect(await field('memberships', bandId, 'deleted'), isTrue);
      (await person.patch('org_memberships', orgId, {
        'deleted': true,
      })).expectStatus(200);
      final back = await person.patch('org_memberships', orgId, {
        'deleted': false,
      });
      expect(back.status, greaterThanOrEqualTo(400));
      expect(await field('org_memberships', orgId, 'deleted'), isTrue);
    });
  });

  group('invitations', () {
    refused(
      'member creates an invitation',
      () => member.send(
        'POST',
        '/api/setding/invites',
        body: {'organization': f.orgId, 'band': f.id},
      ),
    );
    refused(
      'leader invites into the whole organization',
      () => leader.send(
        'POST',
        '/api/setding/invites',
        body: {'organization': f.orgId},
      ),
    );
    refused(
      'leader invites into a band they do not lead',
      () => leader.send(
        'POST',
        '/api/setding/invites',
        body: {'organization': f.orgId, 'band': secondBand},
      ),
    );
    refused(
      'member creates an invitation through the records API',
      () => member.post('invites', {
        'organization': f.orgId,
        'expires': '2030-01-01 00:00:00.000Z',
      }),
    );
    refused(
      'member revokes an invitation',
      () => member.patch('invites', inviteId, {'revoked': true}),
      unchanged: ('invites', () => inviteId, 'revoked'),
    );
    refused(
      'leader extends an invitation',
      () => leader.patch('invites', inviteId, {
        'expires': '2099-01-01 00:00:00.000Z',
      }),
      unchanged: ('invites', () => inviteId, 'expires'),
    );
    refused(
      'member shows an invitation link',
      () => member.send('GET', '/api/setding/invites/$inviteId/link'),
    );
  });

  group('personal data and accounts', () {
    for (final (who, user) in [
      ('organization admin', () => orgAdmin),
      ('librarian', () => librarian),
      ('band leader', () => leader),
      ('outsider', () => outsider),
    ]) {
      refused(
        '$who renames somebody else\'s personal PDF',
        () => user().patch('personal_attachments', personalPdf, {
          'name': 'taken',
        }),
        unchanged: ('personal_attachments', () => personalPdf, 'name'),
      );
      refused(
        '$who deletes somebody else\'s personal PDF',
        () => user().patch('personal_attachments', personalPdf, {
          'deleted': true,
        }),
        unchanged: ('personal_attachments', () => personalPdf, 'deleted'),
      );
      refused(
        '$who purges somebody else\'s personal PDF (#1720)',
        () => user().patch('personal_attachments', personalPdf, {
          'deleted': true,
          'purged': true,
        }),
        unchanged: ('personal_attachments', () => personalPdf, 'purged'),
      );
      refused(
        '$who reads somebody else\'s personal PDF',
        () => user().view('personal_attachments', personalPdf),
      );
    }
    refused(
      'member adds a personal PDF for somebody else',
      () => member.postMultipart(
        'personal_attachments',
        {
          'id': uuid(),
          'user': orgAdmin.id,
          'organization': f.orgId,
          'song': song['id'],
          'name': 'Not mine',
        },
        fileField: 'file',
        bytes: _pdf,
        filename: 'x.pdf',
        contentType: 'application/pdf',
      ),
    );
    refused(
      'member moves their personal PDF to somebody else',
      () => member.patch('personal_attachments', personalPdf, {
        'user': orgAdmin.id,
      }),
      unchanged: ('personal_attachments', () => personalPdf, 'user'),
    );
    // Only a deleted one, from the trash (#1720): on another, `purged` is
    // not taken.
    test('member purges their personal PDF that is not deleted', () async {
      (await member.patch('personal_attachments', personalPdf, {
        'purged': true,
      })).expectStatus(200);
      final stored = await pb.superuser.view(
        'personal_attachments',
        personalPdf,
      );
      expect((stored.json['deleted'], stored.json['purged']), (false, false));
      expect(stored.json['file'], isNotEmpty);
    });
    refused(
      'outsider reads the personal storage of an organization',
      () => outsider.send(
        'GET',
        '/api/setding/organizations/${f.orgId}/personal-storage',
      ),
    );
    refused(
      'member writes a personal adjustment for somebody else',
      () => member.post('overlays', {
        'id': uuid(),
        'user': orgAdmin.id,
        'song': song['id'],
        'data': {'transpose': 1},
      }),
    );
    refused(
      'outsider writes a personal adjustment for a song they cannot see',
      () => outsider.post('overlays', {
        'id': uuid(),
        'user': outsider.id,
        'song': song['id'],
        'data': {'transpose': 1},
      }),
    );
    refused(
      'member writes settings for somebody else',
      () => member.post('user_settings', {
        'id': uuid(),
        'user': orgAdmin.id,
        'data': <String, dynamic>{},
      }),
    );
    refused(
      'member renames somebody else\'s account',
      () => member.patch('users', orgAdmin.id, {'name': 'hacked'}),
      unchanged: ('users', () => orgAdmin.id, 'name'),
    );
    refused(
      'member deletes somebody else\'s account',
      () => member.send(
        'DELETE',
        '/api/collections/users/records/${orgAdmin.id}',
        body: {'password': 'password-123'},
      ),
      unchanged: ('users', () => orgAdmin.id, 'email'),
    );
    refused(
      'member deletes their own account without the password (ADR-0052)',
      () => member.delete('users', member.id),
      unchanged: ('users', () => member.id, 'email'),
    );
    refused(
      'only organization admin deletes their own account (ADR-0052)',
      () => orgAdmin.send(
        'DELETE',
        '/api/collections/users/records/${orgAdmin.id}',
        body: {'password': 'password-123'},
      ),
      unchanged: ('org_memberships', () => adminOrgMembership, 'deleted'),
    );
    refused(
      'member changes somebody else\'s password (issue #779)',
      () => member.patch('users', orgAdmin.id, {
        'password': 'hacked-password',
        'passwordConfirm': 'hacked-password',
      }),
    );
    refused(
      'member changes their password without the current one (issue #779)',
      () => member.patch('users', member.id, {
        'password': 'changed-password',
        'passwordConfirm': 'changed-password',
      }),
    );
    refused(
      'member changes their email without confirmation',
      () => member.patch('users', member.id, {'email': 'new@setding.test'}),
      unchanged: ('users', () => member.id, 'email'),
    );
    refused(
      'member marks their account as verified',
      () => member.patch('users', member.id, {'verified': true}),
      unchanged: ('users', () => member.id, 'verified'),
    );
    refused(
      'guest signs up as verified',
      () => pb.guest.post('users', {
        'email': 'self-${uuid()}@setding.test',
        'password': 'password-123',
        'passwordConfirm': 'password-123',
        'verified': true,
      }),
    );
  });

  group('allowed (controls)', () {
    late BandFixture h;

    setUpAll(() async => h = await BandFixture.create(pb));

    test('band leaders rename their band', () async {
      final leader = await h.addLeader();
      (await leader.patch('bands', h.id, {'name': 'New'})).expectStatus(200);
    });

    test('set planners create sets', () async {
      final planner = await h.addPlanner();
      (await planner.post('setlists', newSet(h.id))).expectStatus(200);
    });

    test('set planners see the sets of the other bands of the organization '
        'read-only; members, librarians and other organizations do not '
        '(ADR-0081)', () async {
      final planner = await h.addPlanner();
      final second = await h.admin.post('bands', {
        'name': 'Second',
        'organization': h.orgId,
      });
      second.expectStatus(200);
      final set = await h.admin.post('setlists', {
        ...newSet(second.json['id'] as String),
        'gig_date': DateTime.now().toUtc().toIso8601String().replaceFirst(
          'T',
          ' ',
        ),
      });
      set.expectStatus(200);
      Future<List<Object?>> ids(Client user) async {
        final r = await user.send('GET', '/api/setding/org-sets');
        r.expectStatus(200);
        return [for (final s in r.json['sets'] as List) (s as Map)['id']];
      }

      expect(await ids(planner), [set.json['id']]);
      final librarian = await pb.signUp('Librarian');
      await BandFixture.addOrgMember(pb, h.orgId, librarian, role: 'librarian');
      for (final user in [h.member, librarian, g.admin]) {
        expect(await ids(user), isEmpty);
      }
      // Read-only: the records API still refuses the planner.
      (await planner.patch('setlists', set.json['id'] as String, {
        'name': 'x',
      })).expectStatus(404);
      expect(
        (await pb.superuser.view(
          'setlists',
          set.json['id'] as String,
        )).json['name'],
        'S',
      );
    });

    test('set planners choose a lineup with a substitute, who gets the set '
        'and the planner the mail addresses (ADR-0061)', () async {
      final planner = await h.addPlanner();
      final substitute = await pb.signUp('Substitute');
      await BandFixture.addOrgMember(pb, h.orgId, substitute);
      final set = await planner.post('setlists', {
        ...newSet(h.id),
        'lineup': [substitute.id],
        'lineup_custom': true,
      });
      set.expectStatus(200);
      final sets = await substitute.send('GET', '/api/setding/lineup');
      sets.expectStatus(200);
      expect(
        [for (final s in sets.json['sets'] as List) (s as Map)['id']],
        [set.json['id']],
      );
      (await planner.send(
        'GET',
        '/api/setding/lineup/${set.json['id']}/emails',
      )).expectStatus(200);
    });

    test('set planners create a contact and put it in a lineup; '
        'organization admins delete it (ADR-0064)', () async {
      final planner = await h.addPlanner();
      final contact = await planner.post('contacts', {
        'id': uuid(),
        'organization': h.orgId,
        'first_name': 'Guest',
      });
      contact.expectStatus(200);
      (await planner.post('setlists', {
        ...newSet(h.id),
        'lineup_contacts': [contact.json['id']],
        'lineup_custom': true,
      })).expectStatus(200);
      (await h.admin.patch('contacts', contact.json['id'] as String, {
        'deleted': true,
      })).expectStatus(200);
    });

    test('band leaders invite a contact into their band (ADR-0064)', () async {
      final leader = await h.addLeader();
      final contact = await leader.post('contacts', {
        'id': uuid(),
        'organization': h.orgId,
        'first_name': 'Guest',
      });
      contact.expectStatus(200);
      (await leader.send(
        'POST',
        '/api/setding/invites',
        body: {
          'organization': h.orgId,
          'band': h.id,
          'contact': contact.json['id'],
        },
      )).expectStatus(200);
    });

    test('librarians create songs', () async {
      final librarian = await pb.signUp('Librarian');
      await BandFixture.addOrgMember(pb, h.orgId, librarian, role: 'librarian');
      (await librarian.post('songs', newSong(h.orgId))).expectStatus(200);
    });

    test('band leaders create songs and invite into their band', () async {
      final leader = await h.addLeader();
      (await leader.post('songs', newSong(h.orgId))).expectStatus(200);
      (await leader.send(
        'POST',
        '/api/setding/invites',
        body: {'organization': h.orgId, 'band': h.id},
      )).expectStatus(200);
    });

    test('members report mistakes, librarians resolve them', () async {
      final librarian = await pb.signUp('Librarian');
      await BandFixture.addOrgMember(pb, h.orgId, librarian, role: 'librarian');
      final song = await h.createSong(h.admin);
      final r = await h.member.post('song_reports', {
        'id': uuid(),
        'song': song['id'],
        'organization': h.orgId,
        'category': 'lyrics',
      });
      r.expectStatus(200);
      (await librarian.patch('song_reports', r.json['id'] as String, {
        'status': 'resolved',
        'resolution': 'Fixed',
      })).expectStatus(200);
      (await librarian.patch('songs', song['id'] as String, {
        'review_state': 'to_review',
      })).expectStatus(200);
    });

    test('members and substitutes add personal PDFs and read their own '
        'storage', () async {
      for (final user in [member, substitute]) {
        (await user.postMultipart(
          'personal_attachments',
          {
            'id': uuid(),
            'user': user.id,
            'organization': f.orgId,
            'song': song['id'],
            'name': 'Mine',
          },
          fileField: 'file',
          bytes: _pdf,
          filename: 'mine.pdf',
          contentType: 'application/pdf',
        )).expectStatus(200);
        (await user.send(
          'GET',
          '/api/setding/organizations/${f.orgId}/personal-storage',
        )).expectStatus(200);
      }
    });

    test('librarians and band leaders read the storage usage', () async {
      for (final user in [librarian, leader, orgAdmin]) {
        (await user.send(
          'GET',
          '/api/setding/organizations/${f.orgId}/storage',
        )).expectStatus(200);
      }
    });

    test('organization admins change the names of their people', () async {
      final person = await pb.signUp('Person');
      await BandFixture.addOrgMember(pb, h.orgId, person);
      (await h.admin.send(
        'POST',
        '/api/setding/organizations/${h.orgId}/people/${person.id}/name',
        body: {'first_name': 'New', 'last_name': 'Name'},
      )).expectStatus(200);
      expect(await field('users', person.id, 'name'), 'New Name');
    });

    test('organization admins change organization roles', () async {
      final person = await pb.signUp('Person');
      final m = await BandFixture.addOrgMember(pb, h.orgId, person);
      (await h.admin.patch('org_memberships', m['id'] as String, {
        'role': 'librarian',
      })).expectStatus(200);
    });
  });
}
