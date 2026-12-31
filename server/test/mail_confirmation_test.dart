// The mailbox entered at /operator (lib/mail_settings.js), new accounts that
// confirm their address through a link and agree to the terms on the page
// behind it, and the proof of that. docs/VERTRAG.md names these tests.
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:songsetcentral_server/fake_smtp.dart';
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

const _operator = '/api/ssc/operator';

void main() {
  late FakeSmtp smtp;

  /// The server of the test once it was started again.
  PocketBase? restarted;
  setUp(() async {
    restarted = null;
    smtp = await FakeSmtp.start();
  });
  tearDown(() => smtp.stop());

  /// A server as an installation has it: nothing said about confirming.
  Future<PocketBase> start([Map<String, String> more = const {}]) async {
    final pb = await PocketBase.start(
      environment: {'SSC_EMAIL_VERIFICATION': '', ...more},
    );
    addTearDown(() => (restarted ?? pb).stop());
    (await pb.superuser.send(
      'PATCH',
      '/api/settings',
      body: {
        'meta': {'appURL': '${pb.baseUrl}'},
      },
    )).expectStatus(200);
    return pb;
  }

  Map<String, dynamic> box([Map<String, dynamic> more = const {}]) => {
    'host': '127.0.0.1',
    'port': smtp.port,
    'username': '',
    'password': '',
    'from': 'chor@example.org',
    ...more,
  };

  Future<Response> save(Client c, Map<String, dynamic> body) =>
      c.send('POST', '$_operator/mail-settings', body: body);

  Future<Map<String, dynamic>> shown(PocketBase pb) async {
    final r = await pb.superuser.send('GET', '$_operator/status');
    r.expectStatus(200);
    return (r.json['mail'] as Map)['box'] as Map<String, dynamic>;
  }

  Future<String> confirmation(PocketBase pb) async =>
      (await pb.guest.send('GET', '/api/ssc/config')).json['emailVerification']
          as String;

  Future<void> terms(PocketBase pb, String de, [String en = '']) async =>
      (await pb.superuser.send(
        'POST',
        '$_operator/legal',
        body: {'kind': 'terms', 'de': de, 'en': en},
      )).expectStatus(200);

  Future<Response> signUp(PocketBase pb, String email) =>
      pb.guest.post('users', {
        'email': email,
        'password': 'password-123',
        'passwordConfirm': 'password-123',
        'first_name': 'Neu',
        'last_name': 'Test',
      });

  Future<Response> signIn(PocketBase pb, String email) => pb.guest.send(
    'POST',
    '/api/collections/users/auth-with-password',
    body: {'identity': email, 'password': 'password-123'},
  );

  Uri linkIn(PocketBase pb, Mail mail) => Uri.parse(
    mail.links
        .firstWhere((l) => l.startsWith('${pb.baseUrl}/confirm-email/'))
        .replaceAll(RegExp(r'\)+$'), ''),
  );

  Future<http.Response> confirm(Uri link, Map<String, String> body) =>
      http.post(link, body: body, headers: {'accept-language': 'de'});

  String codeOf(Response r) =>
      ((r.json['data'] as Map).values.single as Map)['code'] as String;

  group('the mailbox', () {
    test('is entered at /operator, and the password never comes out', () async {
      final pb = await start();
      expect((await shown(pb))['enabled'], isFalse);
      expect(await confirmation(pb), 'off');

      final saved = await save(
        pb.superuser,
        box({'username': 'chor@example.org', 'password': 'sehr-geheim'}),
      );
      saved.expectStatus(200);
      expect(saved.json['ok'], isTrue, reason: '${saved.json}');
      expect(smtp.signedInWith, '\x00chor@example.org\x00sehr-geheim');
      expect(smtp.take(), hasLength(1), reason: 'the test mail');
      final now = await shown(pb);
      expect(now['host'], '127.0.0.1');
      expect(now['hasPassword'], isTrue);
      expect(now['from'], 'chor@example.org');
      final status = await pb.superuser.send('GET', '$_operator/status');
      for (final r in [saved, status]) {
        expect(r.raw.body, isNot(contains('geheim')));
      }
      expect(await confirmation(pb), 'required');

      // An empty password keeps the old one, but only for the same mailbox.
      final again = await save(
        pb.superuser,
        box({'username': 'chor@example.org', 'from': 'neu@example.org'}),
      );
      expect(again.json['ok'], isTrue);
      expect(smtp.signedInWith, endsWith('sehr-geheim'));
      for (final other in [
        {'username': 'chor@example.org', 'host': 'boese.example.org'},
        {'username': 'chor@example.org', 'port': 2525},
        {'username': 'anders@example.org'},
      ]) {
        final r = await save(pb.superuser, box(other));
        r.expectStatus(400);
        expect(codeOf(r), 'password_needed', reason: '$other');
      }

      // Taken away again.
      (await save(pb.superuser, {'enabled': false})).expectStatus(200);
      final gone = await shown(pb);
      expect(gone['enabled'], isFalse);
      expect(gone['hasPassword'], isFalse);
      expect(await confirmation(pb), 'off');
    });

    test('one that does not work is not saved', () async {
      final pb = await start();
      smtp.refuse = true;
      final r = await save(pb.superuser, box());
      r.expectStatus(200);
      expect(r.json['ok'], isFalse);
      expect(r.json['error'], isNotEmpty);
      expect((await shown(pb))['enabled'], isFalse);
      expect(await confirmation(pb), 'off');

      // Nor does it replace one that works.
      smtp.refuse = false;
      expect((await save(pb.superuser, box())).json['ok'], isTrue);
      final bad = await save(pb.superuser, box({'port': 1}));
      expect(bad.json['ok'], isFalse);
      expect((await shown(pb))['port'], smtp.port);
      final test = await pb.superuser.send('POST', '$_operator/test-mail');
      expect(test.json['ok'], isTrue, reason: '${test.json}');
    });

    test('wrong entries are refused by name', () async {
      final pb = await start();
      for (final (entry, code) in [
        ({'host': ''}, 'invalid_host'),
        ({'host': 'mail example'}, 'invalid_host'),
        ({'host': 'https://mail.example.org'}, 'invalid_host'),
        ({'port': 0}, 'invalid_port'),
        ({'port': 'x'}, 'invalid_port'),
        ({'from': 'Chor <chor@example.org>'}, 'invalid_from'),
        ({'from': ''}, 'invalid_from'),
        ({'username': 'a\r\nb', 'password': 'x'}, 'invalid_username'),
        ({'username': 'a', 'password': 'x\r\ny'}, 'invalid_password'),
        ({'username': 'a'}, 'password_needed'),
      ]) {
        final r = await save(pb.superuser, box(entry));
        r.expectStatus(400);
        expect(codeOf(r), code, reason: '$entry');
      }
    });

    test('only the operator may, and the configuration wins', () async {
      final pb = await start({
        'SSC_SMTP_HOST': '127.0.0.1',
        'SSC_SMTP_PORT': '${smtp.port}',
        'SSC_MAIL_FROM': 'chor@example.org',
      });
      expect((await shown(pb))['fixed'], isTrue);
      final r = await save(pb.superuser, box());
      r.expectStatus(400);
      expect(codeOf(r), 'set_by_environment');
      (await save(pb.superuser, {'enabled': false})).expectStatus(400);

      (await pb.superuser.send(
        'POST',
        '$_operator/email-confirmation',
        body: {'mode': 'off'},
      )).expectStatus(200);
      final f = await BandFixture.create(pb);
      for (final c in <Client>[f.admin, f.member, pb.guest]) {
        for (final r in [
          await save(c, box()),
          await c.send(
            'POST',
            '$_operator/email-confirmation',
            body: {'mode': 'auto'},
          ),
          await c.send('GET', '$_operator/terms'),
        ]) {
          expect(r.status, anyOf(401, 403));
        }
      }
      expect(await confirmation(pb), 'off');
    });
  });

  group('a new account', () {
    test('opens the link, reads the terms and agrees before it can '
        'sign in', () async {
      final pb = await start();
      expect((await save(pb.superuser, box())).json['ok'], isTrue);
      smtp.take();
      await terms(pb, '# Regeln\nNur <eigene> Lieder.', 'Own songs only.');

      const email = 'neu@example.org';
      (await signUp(pb, email)).expectStatus(200);
      final refused = await signIn(pb, email);
      refused.expectStatus(403);
      expect(codeOf(refused), 'email_not_verified');
      // Signing up and the sign-in right after it: one mail.
      final link = linkIn(pb, smtp.take().single);

      final page = await http.get(link, headers: {'accept-language': 'de'});
      expect(page.statusCode, 200);
      expect(page.body, contains('Angaben des Betreibers dieser Zentrale'));
      expect(page.body, contains('Nur &lt;eigene&gt; Lieder.'));
      expect(page.body, contains('type="checkbox" name="agree"'));
      final wording = RegExp(
        'name="terms" value="([0-9a-f]+)"',
      ).firstMatch(page.body)!.group(1)!;

      // Neither opening the page nor the button without the tick is enough.
      final missing = await confirm(link, {'terms': wording});
      expect(missing.statusCode, 400);
      expect(missing.body, contains('role="alert"'));
      (await signIn(pb, email)).expectStatus(403);

      // The terms change while the page is open: read again.
      await terms(pb, 'Neue Regeln', 'Own songs only.');
      final old = await confirm(link, {'terms': wording, 'agree': 'yes'});
      expect(old.statusCode, 409);
      expect(old.body, contains('Neue Regeln'));
      (await signIn(pb, email)).expectStatus(403);
      expect(await pb.superuser.list('terms_acceptances'), isEmpty);
      expect(await pb.superuser.list('terms_versions'), isEmpty);

      final now = RegExp(
        'name="terms" value="([0-9a-f]+)"',
      ).firstMatch(old.body)!.group(1)!;
      final done = await confirm(link, {'terms': now, 'agree': 'yes'});
      expect(done.statusCode, 200);
      final signedIn = await signIn(pb, email);
      signedIn.expectStatus(200);

      // The app does not ask again.
      final user = User(
        pb,
        signedIn.field('record.id') as String,
        signedIn.json['token'] as String,
      );
      expect((await user.send('GET', '/api/ssc/legal/terms')).json, {
        'version': now,
        'accepted': true,
      });
      final kept = (await pb.superuser.list('terms_acceptances')).single;
      expect(kept['way'], 'email');
      expect(kept['version'], now);
      // Opening the link once more changes nothing.
      expect((await http.get(link)).statusCode, 200);
      expect(await pb.superuser.list('terms_acceptances'), hasLength(1));
    });

    test('without terms the button alone is enough', () async {
      final pb = await start();
      await save(pb.superuser, box());
      smtp.take();
      (await signUp(pb, 'neu@example.org')).expectStatus(200);
      final link = linkIn(pb, smtp.take().single);
      expect((await http.get(link)).body, isNot(contains('checkbox')));
      expect((await confirm(link, {})).statusCode, 200);
      (await signIn(pb, 'neu@example.org')).expectStatus(200);
      expect(await pb.superuser.list('terms_acceptances'), isEmpty);
    });

    test('without a mailbox, or when it is turned off, signs in at once; '
        'accounts from before always do', () async {
      final pb = await start();
      (await signUp(pb, 'vorher@example.org')).expectStatus(200);
      (await signIn(pb, 'vorher@example.org')).expectStatus(200);

      await Future<void>.delayed(const Duration(milliseconds: 20));
      await save(pb.superuser, box());
      (await signIn(pb, 'vorher@example.org')).expectStatus(200);
      (await signUp(pb, 'neu@example.org')).expectStatus(200);
      (await signIn(pb, 'neu@example.org')).expectStatus(403);

      Future<Response> choose(String mode) => pb.superuser.send(
        'POST',
        '$_operator/email-confirmation',
        body: {'mode': mode},
      );
      (await choose('manchmal')).expectStatus(400);
      final off = await choose('off');
      expect(off.json, {'mode': 'off', 'fixed': false, 'active': false});
      expect(await confirmation(pb), 'off');
      (await signIn(pb, 'neu@example.org')).expectStatus(200);
      // On again: whoever is in stays in.
      await Future<void>.delayed(const Duration(milliseconds: 20));
      expect((await choose('auto')).json['active'], isTrue);
      (await signIn(pb, 'neu@example.org')).expectStatus(200);
      // Also after a restart.
      final again = restarted = await pb.restart();
      expect(await confirmation(again), 'required');
      (await signIn(again, 'neu@example.org')).expectStatus(200);
    });
  });

  test('the proof has the wording of every version, until the account '
      'is deleted', () async {
    final pb = await start();
    final f = await BandFixture.create(pb);
    Future<void> agree(User u) async {
      final v = (await u.send('GET', '/api/ssc/legal/terms')).json['version'];
      (await u.send(
        'POST',
        '/api/ssc/legal/terms',
        body: {'version': v},
      )).expectStatus(200);
    }

    Future<Map<String, dynamic>> proof([String search = '']) async {
      final r = await pb.superuser.send(
        'GET',
        '$_operator/terms?search=${Uri.encodeQueryComponent(search)}',
      );
      r.expectStatus(200);
      return r.json;
    }

    expect((await proof())['versions'], isEmpty);
    await terms(pb, 'Eins');
    await agree(f.member);
    await terms(pb, 'Zwei', 'Two');
    await agree(f.member);
    await agree(f.admin);

    final all = await proof();
    final versions = (all['versions'] as List).cast<Map<String, dynamic>>();
    expect(versions.map((v) => v['texts']), [
      {'de': 'Zwei', 'en': 'Two'},
      {'de': 'Eins'},
    ]);
    expect(versions.map((v) => v['people']), [2, 1]);
    expect(versions.first['version'], all['current']);
    expect(all['agreed'], 2);
    expect(all['total'], 3);
    final people = (all['people'] as List).cast<Map<String, dynamic>>();
    expect(people.map((p) => p['way']).toSet(), {'app'});
    expect(jsonEncode(all), isNot(contains('127.0.0.1')), reason: 'no IP');
    final email =
        (await pb.superuser.view('users', f.admin.id)).json['email'] as String;
    expect((await proof(email.toUpperCase()))['total'], 1);
    expect((await proof('%'))['total'], 0, reason: 'no wildcards');

    // Nobody but the operator reads the versions kept.
    for (final c in <Client>[f.admin, f.member, pb.guest]) {
      expect(
        (await c.send('GET', '/api/collections/terms_versions/records')).status,
        isNot(200),
      );
    }

    (await pb.superuser.delete('users', f.member.id)).expectStatus(204);
    final after = await proof();
    expect(after['total'], 1);
    expect(after['versions'], hasLength(2));
  });

  test('an installation with a mail server from before keeps its '
      'accounts', () async {
    final before = await PocketBase.start(
      migrationsBefore: '1801600000_terms_wording.js',
      environment: {
        'SSC_EMAIL_VERIFICATION': '',
        'SSC_SMTP_HOST': '127.0.0.1',
        'SSC_SMTP_PORT': '${smtp.port}',
        'SSC_MAIL_FROM': 'chor@example.org',
      },
    );
    // As 0.1.16 left it: accounts, and nothing noted about confirming.
    final db = '${before.dataDir}/data.db';
    (await before.superuser.post('users', {
      'email': 'alt@example.org',
      'password': 'password-123',
      'passwordConfirm': 'password-123',
      'first_name': 'Alt',
      'last_name': 'Test',
    })).expectStatus(200);
    final cleared = await Process.run('sqlite3', [
      db,
      "DELETE FROM ssc_state WHERE key = 'email_verification'",
    ]);
    expect(cleared.exitCode, 0, reason: '${cleared.stderr}');
    await Future<void>.delayed(const Duration(milliseconds: 20));
    final pb = await before.upgrade();
    addTearDown(pb.stop);
    expect(await confirmation(pb), 'required');
    (await signIn(pb, 'alt@example.org')).expectStatus(200);
  });
}
