// Requests for a new organization on an invite-only server (ADR-0079,
// stage 2, issue #1600): asking, the operator's mail and decision page,
// approving, declining, the limits and what nobody may do.
import 'package:http/http.dart' as http;
import 'package:setding_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'package:setding_server/fake_smtp.dart';

const _operator = 'orgs@example.org';

const _on = {
  'SETDING_REGISTRATION': 'invite_only',
  'SETDING_OPERATOR_CONTACT': _operator,
  'SETDING_ORG_REQUESTS': 'on',
};

const _route = '/api/setding/organization-requests';

Future<void> _useSmtp(PocketBase pb, FakeSmtp smtp) async {
  (await pb.superuser.send(
    'PATCH',
    '/api/settings',
    body: {
      'meta': {
        'appURL': pb.baseUrl.toString(),
        'senderName': 'setDING',
        'senderAddress': 'noreply@setding.test',
      },
      'smtp': {
        'enabled': true,
        'host': '127.0.0.1',
        'port': smtp.port,
        'tls': false,
      },
    },
  )).expectStatus(200);
}

void main() {
  late PocketBase pb;
  late FakeSmtp smtp;

  setUpAll(() async {
    smtp = await FakeSmtp.start();
    pb = await PocketBase.start(environment: _on);
    await _useSmtp(pb, smtp);
  });
  tearDownAll(() async {
    await pb.stop();
    await smtp.stop();
  });

  Future<List<Map<String, dynamic>>> requests() =>
      pb.superuser.list('org_requests');

  /// The organizations that exist before a test.
  var known = <Object?>{};

  /// The organizations created in the running test.
  Future<List<Map<String, dynamic>>> organizations() async => [
    for (final org in await pb.superuser.list('organizations'))
      if (!known.contains(org['id'])) org,
  ];

  // Every test starts without requests and mails.
  setUp(() async {
    for (final r in await requests()) {
      (await pb.superuser.delete(
        'org_requests',
        r['id'] as String,
      )).expectStatus(204);
    }
    known = {
      for (final org in await pb.superuser.list('organizations')) org['id'],
    };
    smtp
      ..refuse = false
      ..take();
  });

  Future<Response> ask(Client client, Map<String, dynamic> body) =>
      client.send('POST', _route, body: body);

  /// The link of the operator's mail for [decision], as a path.
  String link(Mail mail, String decision) {
    final url = mail.links.singleWhere((l) => l.endsWith('decision=$decision'));
    final uri = Uri.parse(url);
    expect(uri.origin, pb.baseUrl.origin);
    return '${uri.path}?${uri.query}';
  }

  /// Presses the button of the decision page.
  Future<http.Response> decide(
    String path,
    String decision, {
    String? reason,
  }) => http.post(
    pb.baseUrl.resolve(path),
    body: {'decision': decision, 'reason': ?reason},
  );

  /// An account's request and the operator's mail about it.
  Future<({User user, Mail mail, String id})> requested({
    String name = 'Music School',
    String locale = 'en',
  }) async {
    final user = await pb.signUp();
    final r = await ask(user, {'name': name, 'locale': locale});
    r.expectStatus(200);
    return (
      user: user,
      mail: smtp.take().single,
      id: r.field('request.id') as String,
    );
  }

  Future<Map<String, dynamic>> stored(String id) async =>
      (await pb.superuser.view('org_requests', id)).json;

  /// The mails of a decision: checks the one that tells the operator
  /// (issue #1706) and returns the one to the person who asked.
  Mail decided(String outcome) {
    final mails = smtp.take();
    expect(mails, hasLength(2));
    final note = mails.singleWhere((m) => m.to.single == _operator);
    expect(note.subject, endsWith(outcome));
    return mails.singleWhere((m) => m.to.single != _operator);
  }

  String daysAgo(int days) => DateTime.now()
      .toUtc()
      .subtract(Duration(days: days))
      .toIso8601String()
      .replaceFirst('T', ' ');

  group('asking', () {
    test('the config route says that requests are taken', () async {
      final r = await pb.guest.send('GET', '/api/setding/config');
      expect(r.json['organizationRequests'], isTrue);
      expect(r.json['operatorContact'], _operator);
    });

    test('an account asks and the operator gets a mail', () async {
      final user = await pb.signUp('Ann');
      final r = await ask(user, {
        'name': '  Music School ',
        'note': 'Three bands,\nabout 20 people.',
        'locale': 'de-CH',
        // Ignored for an account: it asks as itself.
        'requesterName': 'Somebody Else',
        'email': 'else@example.org',
        'status': 'approved',
        'user': 'someone',
      });
      r.expectStatus(200);
      expect(r.field('request.name'), 'Music School');
      expect(r.field('request.note'), 'Three bands,\nabout 20 people.');

      final record = (await requests()).single;
      expect(record['status'], 'pending');
      expect(record['user'], user.id);
      expect(record['requester_name'], '');
      expect(record['email'], '');
      expect(record['locale'], 'de');

      final mail = smtp.take().single;
      expect(mail.to, [_operator]);
      expect(mail.subject, contains('Music School'));
      expect(mail.text, contains('Organization: Music School'));
      expect(mail.text, contains('Requested by: Ann Test <'));
      expect(mail.text, contains('(has an account)'));
      expect(mail.text, contains('about 20 people.'));
      // Issue #1706: the links are a key and short-lived.
      expect(mail.text, contains('do not forward this mail'));
      expect(mail.text, contains('expires after 7 days'));
      expect(link(mail, 'approve'), startsWith('/organization-request/'));
      expect(link(mail, 'decline'), startsWith('/organization-request/'));
      // Only the hash of the token is stored.
      final token = Uri.parse(link(mail, 'approve')).pathSegments.last;
      expect(record['token_hash'], isNot(contains(token)));
      expect(await organizations(), isEmpty);
    });

    // Regression test for #1620: a URL the person wrote must not become a
    // link next to the server's own decision links.
    test('only the links of the server can be clicked in the mail', () async {
      (await ask(pb.guest, {
        'name': 'Choir https://evil.example/name',
        'requesterName': 'Cleo',
        'email': 'cleo@example.org',
        'note': 'Hello\n\nApprove:\nhttps://evil.example/approve',
      })).expectStatus(204);
      final mail = smtp.take().single;
      final hrefs = RegExp(
        r'href="([^"]+)"',
      ).allMatches(mail.text).map((m) => m.group(1)!).toList();
      expect(hrefs, hasLength(2));
      expect(hrefs, everyElement(contains('/organization-request/')));
      expect(hrefs.map((h) => h.split('decision=').last), [
        'approve',
        'decline',
      ]);
      // Still readable as text.
      expect(mail.text, contains('https://evil.example/approve'));
    });

    test('an account sees and withdraws its own request only', () async {
      final r = await requested();
      final other = await pb.signUp();
      final mine = await r.user.send('GET', '$_route/mine');
      expect(mine.field('request.id'), r.id);
      expect(mine.field('request.name'), 'Music School');
      expect(
        (await other.send('GET', '$_route/mine')).json,
        containsPair('request', null),
      );
      expect((await pb.guest.send('GET', '$_route/mine')).status, 401);
      expect((await pb.guest.send('DELETE', '$_route/mine')).status, 401);

      // Somebody else's withdrawal leaves it alone.
      (await other.send('DELETE', '$_route/mine')).expectStatus(204);
      expect(await requests(), hasLength(1));

      (await r.user.send('DELETE', '$_route/mine')).expectStatus(204);
      expect(await requests(), isEmpty);
      // The operator's links are worth nothing any more.
      final page = await pb.guest.send('GET', link(r.mail, 'approve'));
      expect(page.status, 410);
      expect(
        (await decide(link(r.mail, 'approve'), 'approve')).statusCode,
        410,
      );
      expect(await organizations(), isEmpty);
    });

    test('one open request per account', () async {
      final r = await requested();
      final again = await ask(r.user, {'name': 'Another'});
      expect(again.status, 409);
      expect(again.field('data.name.code'), 'pending_exists');
      expect(await requests(), hasLength(1));
      expect(smtp.take(), isEmpty);
    });

    test(
      'a person without an account gives a name and a mail address',
      () async {
        for (final body in [
          {'name': 'Choir'},
          {'name': 'Choir', 'requesterName': 'Cleo'},
          {'name': 'Choir', 'requesterName': 'Cleo', 'email': 'not an address'},
          {
            'name': 'Choir',
            'requesterName': 'Cleo',
            'email': 'a@b.org,c@d.org',
          },
          {'name': 'Choir', 'requesterName': ' ', 'email': 'cleo@example.org'},
        ]) {
          expect((await ask(pb.guest, body)).status, 400, reason: '$body');
        }
        expect(await requests(), isEmpty);
        expect(smtp.take(), isEmpty);

        final r = await ask(pb.guest, {
          'name': 'Choir',
          'requesterName': 'Cleo Graf',
          'email': ' Cleo@Example.org ',
          'locale': 'fr',
        });
        r.expectStatus(204);
        expect(r.raw.body, isEmpty);
        final record = (await requests()).single;
        expect(record['user'], '');
        expect(record['requester_name'], 'Cleo Graf');
        expect(record['email'], 'cleo@example.org');
        final mail = smtp.take().single;
        expect(mail.to, [_operator]);
        expect(mail.text, contains('Cleo Graf <cleo@example.org>'));
        expect(mail.text, contains('(no account yet)'));
      },
    );

    test(
      'a second request for a mail address looks accepted but is not',
      () async {
        final body = {
          'name': 'Choir',
          'requesterName': 'Cleo',
          'email': 'cleo@example.org',
        };
        (await ask(pb.guest, body)).expectStatus(204);
        smtp.take();
        final again = await ask(pb.guest, {...body, 'name': 'Other'});
        // The same answer, so nobody learns that the address has a request.
        expect(again.status, 204);
        expect(again.raw.body, isEmpty);
        expect((await requests()).single['name'], 'Choir');
        expect(smtp.take(), isEmpty);
      },
    );

    test('a name is needed and stays one line', () async {
      final user = await pb.signUp();
      for (final name in ['', '   ', '\n']) {
        final r = await ask(user, {'name': name});
        expect(r.status, 400);
        expect(r.field('data.name.code'), 'required');
      }
      expect(await requests(), isEmpty);

      // A line break in the name adds no header to the mail.
      (await ask(user, {
        'name': 'School\r\nBcc: evil@example.org',
      })).expectStatus(200);
      expect((await requests()).single['name'], 'School Bcc: evil@example.org');
      final mail = smtp.take().single;
      expect(mail.to, [_operator]);
      expect(mail.raw.split('\r\n\r\n').first, isNot(contains('\nBcc:')));
    });

    test('at most 20 open requests on the server', () async {
      for (var i = 0; i < 20; i++) {
        (await ask(pb.guest, {
          'name': 'Org $i',
          'requesterName': 'Person $i',
          'email': 'person$i@example.org',
        })).expectStatus(204);
      }
      smtp.take();
      final user = await pb.signUp();
      final full = await ask(user, {'name': 'One more'});
      expect(full.status, 409);
      expect(full.field('data.name.code'), 'requests_full');
      final guest = await ask(pb.guest, {
        'name': 'One more',
        'requesterName': 'Late',
        'email': 'late@example.org',
      });
      expect(guest.status, 409);
      expect(await requests(), hasLength(20));
      expect(smtp.take(), isEmpty);
    });

    test('a superuser token does not ask', () async {
      expect((await ask(pb.superuser, {'name': 'Root'})).status, 403);
      expect(await requests(), isEmpty);
    });

    test('nothing is stored when the operator cannot be mailed', () async {
      smtp.refuse = true;
      final user = await pb.signUp();
      final r = await ask(user, {'name': 'Music School'});
      expect(r.status, 503);
      expect(r.field('data.name.code'), 'mail_failed');
      expect(await requests(), isEmpty);
    });
  });

  group('the records API', () {
    test('opens the requests to nobody but the superuser', () async {
      final r = await requested();
      final other = await pb.signUp();
      for (final client in [pb.guest, r.user, other]) {
        expect(
          (await client.send(
            'GET',
            '/api/collections/org_requests/records',
          )).status,
          403,
        );
        expect(
          (await client.view('org_requests', r.id)).status,
          isIn([403, 404]),
        );
        expect(
          (await client.post('org_requests', {
            'name': 'Sneaky',
            'status': 'approved',
          })).status,
          isIn([400, 403]),
        );
        expect(
          (await client.patch('org_requests', r.id, {
            'status': 'approved',
          })).status,
          isIn([403, 404]),
        );
        expect(
          (await client.delete('org_requests', r.id)).status,
          isIn([403, 404]),
        );
      }
      final record = (await requests()).single;
      expect(record['id'], r.id);
      expect(record['status'], 'pending');
      expect(await organizations(), isEmpty);
      expect((await pb.guest.send('POST', '$_route/sweep')).status, 401);
      expect((await r.user.send('POST', '$_route/sweep')).status, 403);
    });
  });

  group('the decision', () {
    test('opening the links decides nothing', () async {
      final r = await requested(name: 'A <b>bold</b> school');
      for (final decision in ['approve', 'decline']) {
        final page = await pb.guest.send('GET', link(r.mail, decision));
        page.expectStatus(200);
        expect(page.raw.body, contains('A &lt;b&gt;bold&lt;/b&gt; school'));
        expect(page.raw.body, isNot(contains('<b>bold')));
        expect(page.raw.body, contains('name="decision" value="$decision"'));
        expect(
          page.raw.headers['content-security-policy'],
          contains("form-action 'self'"),
        );
        expect(page.raw.headers['referrer-policy'], 'no-referrer');
      }
      expect((await stored(r.id))['status'], 'pending');
      expect(await organizations(), isEmpty);
      expect(smtp.take(), isEmpty);
    });

    test('approving makes the asking account the admin', () async {
      final r = await requested(locale: 'de');
      final page = await decide(link(r.mail, 'approve'), 'approve');
      expect(page.statusCode, 200);
      expect(page.body, contains('Request approved'));

      final org = (await organizations()).single;
      expect(org['name'], 'Music School');
      final members = await pb.superuser.list(
        'org_memberships',
        filter: 'organization = "${org['id']}"',
      );
      expect(members.single['user'], r.user.id);
      expect(members.single['role'], 'admin');
      // The account sees and manages it through the API.
      expect((await r.user.list('organizations')).single['id'], org['id']);
      (await r.user.post('bands', {
        'name': 'Rock',
        'organization': org['id'],
      })).expectStatus(200);

      final record = await stored(r.id);
      expect(record['status'], 'approved');
      expect(record['decided_at'], isNotEmpty);
      final mail = decided('approved');
      expect(mail.to.single, endsWith('@setding.test'));
      expect(mail.subject, contains('«Music School»'));
      expect(mail.text, contains('Deine Anfrage wurde bestätigt.'));

      // The token works once.
      for (final decision in ['approve', 'decline']) {
        expect(
          (await decide(link(r.mail, decision), decision)).statusCode,
          410,
        );
        expect(
          (await pb.guest.send('GET', link(r.mail, decision))).status,
          410,
        );
      }
      expect(await organizations(), hasLength(1));
      expect((await stored(r.id))['status'], 'approved');
      expect(smtp.take(), isEmpty);
      expect(
        (await r.user.send('GET', '$_route/mine')).json,
        containsPair('request', null),
      );
    });

    test('declining mails the reason and creates nothing', () async {
      final r = await requested();
      final page = await decide(
        link(r.mail, 'decline'),
        'decline',
        reason: 'This server is for our church only.\nSorry!',
      );
      expect(page.statusCode, 200);
      expect(page.body, contains('Request declined'));
      final record = await stored(r.id);
      expect(record['status'], 'declined');
      expect(record['reason'], 'This server is for our church only.\nSorry!');
      expect(await organizations(), isEmpty);
      final mail = decided('declined');
      expect(mail.text, contains('was declined.'));
      expect(mail.text, contains('Reason given by the operator:'));
      expect(mail.text, contains('This server is for our church only.'));
      // Decided: approving afterwards does nothing.
      expect(
        (await decide(link(r.mail, 'approve'), 'approve')).statusCode,
        410,
      );
      expect(await organizations(), isEmpty);
    });

    test('declining without a reason says only that', () async {
      final r = await requested();
      expect(
        (await decide(link(r.mail, 'decline'), 'decline')).statusCode,
        200,
      );
      final mail = decided('declined');
      expect(mail.text, contains('was declined.'));
      expect(mail.text, isNot(contains('Reason')));
    });

    test('a person without an account gets a founder invitation', () async {
      (await ask(pb.guest, {
        'name': 'Choir',
        'requesterName': 'Cleo Graf',
        'email': 'cleo@example.org',
        'locale': 'en',
      })).expectStatus(204);
      final operatorMail = smtp.take().single;
      final page = await decide(link(operatorMail, 'approve'), 'approve');
      expect(page.statusCode, 200);
      expect(page.body, contains('founder invitation'));
      // No organization yet: it comes with the invitation.
      expect(await organizations(), isEmpty);

      final mail = decided('approved');
      expect(mail.to, ['cleo@example.org']);
      final invite = mail.links.single;
      expect(invite, startsWith('${pb.baseUrl.origin}/invite/'));
      final token = Uri.parse(invite).pathSegments.last;
      final preview = await pb.guest.send('GET', '/api/setding/invites/$token');
      preview.expectStatus(200);
      expect(preview.field('organization.name'), 'Choir');
      expect(preview.json['founder'], isTrue);

      // Signing up with it and redeeming it founds the organization.
      final signUp = await pb.guest.post('users', {
        'email': 'cleo@example.org',
        'password': 'password-123',
        'passwordConfirm': 'password-123',
        'first_name': 'Cleo',
        'last_name': 'Graf',
        'invite': token,
      });
      signUp.expectStatus(200);
      final auth = await pb.guest.send(
        'POST',
        '/api/collections/users/auth-with-password',
        body: {'identity': 'cleo@example.org', 'password': 'password-123'},
      );
      final cleo = User(
        pb,
        signUp.json['id'] as String,
        auth.json['token'] as String,
      );
      (await cleo.send(
        'POST',
        '/api/setding/invites/$token/redeem',
      )).expectStatus(200);
      final org = (await organizations()).single;
      expect(org['name'], 'Choir');
      expect((await cleo.list('organizations')).single['id'], org['id']);
    });

    test('without the mail a founder invitation is not given', () async {
      (await ask(pb.guest, {
        'name': 'Choir',
        'requesterName': 'Cleo',
        'email': 'cleo@example.org',
      })).expectStatus(204);
      final operatorMail = smtp.take().single;
      final before = (await pb.superuser.list('invites')).length;
      smtp.refuse = true;
      final page = await decide(link(operatorMail, 'approve'), 'approve');
      expect(page.statusCode, 503);
      expect(page.body, contains('still open'));
      expect((await requests()).single['status'], 'pending');
      expect(await pb.superuser.list('invites'), hasLength(before));

      // Once mail works, the same link approves.
      smtp.refuse = false;
      expect(
        (await decide(link(operatorMail, 'approve'), 'approve')).statusCode,
        200,
      );
      expect((await requests()).single['status'], 'approved');
      expect(decided('approved').to, ['cleo@example.org']);
    });

    test('an unknown token or decision does nothing', () async {
      final r = await requested();
      final unknown = '/organization-request/${'A' * 32}';
      expect((await pb.guest.send('GET', unknown)).status, 410);
      expect((await decide(unknown, 'approve')).statusCode, 410);
      expect(
        (await pb.guest.send('GET', '/organization-request/x')).status,
        410,
      );
      expect((await decide(link(r.mail, 'approve'), 'maybe')).statusCode, 400);
      expect((await stored(r.id))['status'], 'pending');
      expect(await organizations(), isEmpty);
    });

    test('in the admin UI the status decides the same way', () async {
      final approve = await requested(name: 'Approved School');
      smtp.take();
      (await pb.superuser.patch('org_requests', approve.id, {
        'status': 'approved',
      })).expectStatus(200);
      expect((await organizations()).single['name'], 'Approved School');
      expect(decided('approved').text, contains('Your request was approved.'));

      final decline = await requested(name: 'Declined School');
      smtp.take();
      (await pb.superuser.patch('org_requests', decline.id, {
        'status': 'declined',
        'reason': 'No room.',
      })).expectStatus(200);
      expect((await stored(decline.id))['reason'], 'No room.');
      expect(decided('declined').text, contains('No room.'));
      expect(await organizations(), hasLength(1));

      // A decided request is not decided again or reopened.
      for (final status in ['pending', 'approved', 'expired']) {
        expect(
          (await pb.superuser.patch('org_requests', decline.id, {
            'status': status,
          })).status,
          400,
        );
      }
      expect((await stored(decline.id))['status'], 'declined');
      expect(await organizations(), hasLength(1));
    });
  });

  // Issue #1706: whoever has the links decides, so the operator hears of
  // every decision and the links are short-lived.
  group('the links as a key', () {
    test('the operator hears of every decision', () async {
      final approve = await requested(name: 'Approved School');
      expect(
        (await decide(link(approve.mail, 'approve'), 'approve')).statusCode,
        200,
      );
      var note = smtp.take().singleWhere((m) => m.to.single == _operator);
      expect(note.subject, contains('Approved School'));
      expect(note.text, contains('was approved.'));
      expect(note.text, contains('Requested by: '));
      expect(note.text, contains('If you did not decide this yourself'));
      // It carries no decision link of its own.
      expect(note.text, isNot(contains('/organization-request/')));

      final decline = await requested(name: 'Declined School');
      expect(
        (await decide(
          link(decline.mail, 'decline'),
          'decline',
          reason: 'No room.',
        )).statusCode,
        200,
      );
      note = smtp.take().singleWhere((m) => m.to.single == _operator);
      expect(note.text, contains('was declined.'));
      expect(note.text, contains('No room.'));

      final admin = await requested(name: 'Admin School');
      (await pb.superuser.patch('org_requests', admin.id, {
        'status': 'approved',
      })).expectStatus(200);
      note = smtp.take().singleWhere((m) => m.to.single == _operator);
      expect(note.subject, contains('Admin School'));
    });

    test('the decision stands when the operator cannot be told', () async {
      final r = await requested();
      smtp.refuse = true;
      expect(
        (await decide(link(r.mail, 'decline'), 'decline')).statusCode,
        200,
      );
      expect((await stored(r.id))['status'], 'declined');
    });

    test('the links decide for 7 days only, before the sweep too', () async {
      final young = await requested(name: 'Young');
      final old = await requested(name: 'Old');
      (await pb.superuser.patch('org_requests', young.id, {
        'requested_at': daysAgo(6),
      })).expectStatus(200);
      (await pb.superuser.patch('org_requests', old.id, {
        'requested_at': daysAgo(8),
      })).expectStatus(200);

      for (final decision in ['approve', 'decline']) {
        expect(
          (await pb.guest.send('GET', link(old.mail, decision))).status,
          410,
        );
        expect(
          (await decide(link(old.mail, decision), decision)).statusCode,
          410,
        );
      }
      expect(
        (await pb.superuser.patch('org_requests', old.id, {
          'status': 'approved',
        })).status,
        400,
      );
      expect((await stored(old.id))['status'], 'pending');
      expect(await organizations(), isEmpty);
      expect(smtp.take(), isEmpty);
      // The account has no open request any more and may ask again.
      expect(
        (await old.user.send('GET', '$_route/mine')).json,
        containsPair('request', null),
      );
      (await ask(old.user, {'name': 'Again'})).expectStatus(200);
      smtp.take();

      (await pb.guest.send(
        'GET',
        link(young.mail, 'approve'),
      )).expectStatus(200);
      expect(
        (await decide(link(young.mail, 'approve'), 'approve')).statusCode,
        200,
      );
      expect((await organizations()).single['name'], 'Young');
    });
  });

  group('old requests', () {
    Future<Map<String, dynamic>> sweep() async {
      final r = await pb.superuser.send('POST', '$_route/sweep');
      r.expectStatus(200);
      return r.json;
    }

    test('expire after 7 days and are deleted 30 days later', () async {
      final old = await requested(name: 'Old');
      final young = await requested(name: 'Young');
      (await pb.superuser.patch('org_requests', old.id, {
        'requested_at': daysAgo(8),
      })).expectStatus(200);
      (await pb.superuser.patch('org_requests', young.id, {
        'requested_at': daysAgo(6),
      })).expectStatus(200);

      expect(await sweep(), {'expired': 1, 'deleted': 0});
      expect((await stored(old.id))['status'], 'expired');
      expect((await stored(young.id))['status'], 'pending');
      // An expired request cannot be approved, and the person may ask again.
      expect(
        (await decide(link(old.mail, 'approve'), 'approve')).statusCode,
        410,
      );
      expect(await organizations(), isEmpty);
      (await ask(old.user, {'name': 'Again'})).expectStatus(200);

      (await pb.superuser.patch('org_requests', old.id, {
        'decided_at': daysAgo(31),
      })).expectStatus(200);
      expect(await sweep(), {'expired': 0, 'deleted': 1});
      expect((await pb.superuser.view('org_requests', old.id)).status, 404);
      expect(await requests(), hasLength(2));
    });

    test('a decided request is deleted 30 days after the decision', () async {
      final r = await requested();
      expect(
        (await decide(link(r.mail, 'decline'), 'decline')).statusCode,
        200,
      );
      expect(await sweep(), {'expired': 0, 'deleted': 0});
      (await pb.superuser.patch('org_requests', r.id, {
        'decided_at': daysAgo(31),
      })).expectStatus(200);
      expect(await sweep(), {'expired': 0, 'deleted': 1});
      expect(await requests(), isEmpty);
    });

    test('a deleted account takes its request along', () async {
      final r = await requested();
      (await pb.superuser.delete('users', r.user.id)).expectStatus(204);
      expect(await requests(), isEmpty);
      expect(
        (await decide(link(r.mail, 'approve'), 'approve')).statusCode,
        410,
      );
      expect(await organizations(), isEmpty);
    });
  });

  group('the request log', () {
    test('does not keep the decision token', () async {
      final r = await requested();
      final path = link(r.mail, 'approve');
      final token = Uri.parse(path).pathSegments.last;
      (await pb.guest.send('GET', path)).expectStatus(200);
      expect((await decide(path, 'approve')).statusCode, 200);

      Future<List<dynamic>> logsWithUrl(String part) async {
        final log = await pb.superuser.send(
          'GET',
          '/api/logs?perPage=200&filter=${Uri.encodeQueryComponent("data.url~'$part'")}',
        );
        log.expectStatus(200);
        return log.json['items'] as List;
      }

      final deadline = DateTime.now().add(const Duration(seconds: 15));
      while ((await logsWithUrl('/organization-request/REDACTED')).length < 2) {
        expect(
          DateTime.now().isBefore(deadline),
          isTrue,
          reason: 'the request log was not written',
        );
        await Future<void>.delayed(const Duration(milliseconds: 250));
      }
      expect(await logsWithUrl(token), isEmpty);
    });
  });

  group('off', () {
    Future<void> expectOff(PocketBase server) async {
      final config = await server.guest.send('GET', '/api/setding/config');
      expect(config.json.containsKey('organizationRequests'), isFalse);
      final user = await server.signUp();
      expect((await ask(user, {'name': 'School'})).status, 404);
      expect(
        (await ask(server.guest, {
          'name': 'School',
          'requesterName': 'Cleo',
          'email': 'cleo@example.org',
        })).status,
        404,
      );
      expect(await server.superuser.list('org_requests'), isEmpty);
    }

    test('by default', () async {
      final server = await PocketBase.start(
        environment: {
          'SETDING_REGISTRATION': 'invite_only',
          'SETDING_OPERATOR_CONTACT': _operator,
        },
      );
      addTearDown(server.stop);
      await _useSmtp(server, smtp);
      await expectOff(server);
    });

    test('without SMTP', () async {
      final server = await PocketBase.start(environment: _on);
      addTearDown(server.stop);
      await expectOff(server);
    });

    test('without an operator contact', () async {
      final server = await PocketBase.start(
        environment: {
          'SETDING_REGISTRATION': 'invite_only',
          'SETDING_ORG_REQUESTS': 'on',
        },
      );
      addTearDown(server.stop);
      await _useSmtp(server, smtp);
      await expectOff(server);
    });

    test('on an open server', () async {
      final server = await PocketBase.start(
        environment: {..._on, 'SETDING_REGISTRATION': 'open'},
      );
      addTearDown(server.stop);
      await _useSmtp(server, smtp);
      await expectOff(server);
    });
  });

  test('the routes are rate limited per client', () async {
    final server = await PocketBase.start(rateLimits: true);
    addTearDown(server.stop);
    final settings = await server.superuser.send('GET', '/api/settings');
    final rules = {
      for (final rule in settings.field('rateLimits.rules') as List)
        (rule as Map)['label']: rule['maxRequests'],
    };
    expect(rules['/api/setding/organization-requests'], 10);
    expect(rules['/organization-request/'], 30);
    final statuses = <int>[];
    for (var i = 0; i < 12; i++) {
      statuses.add((await ask(server.guest, {'name': 'X'})).status);
    }
    // Requests are off on this server (404) until the limit answers.
    expect(statuses.take(10), everyElement(404));
    expect(statuses.last, 429);
  });
}
