// Regression test for #1801: the links in the mails to reset a password and
// to confirm an address led into PocketBase's admin UI, which hosts restrict
// (ADR-0014). They open the server's own pages (ADR-0016).
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:songsetcentral_server/fake_smtp.dart';
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

Future<void> _useSmtp(PocketBase pb, FakeSmtp smtp) async {
  (await pb.superuser.send(
    'PATCH',
    '/api/settings',
    body: {
      'meta': {
        'appURL': pb.baseUrl.toString(),
        'senderName': 'SongSetCentral',
        'senderAddress': 'noreply@songsetcentral.test',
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
    pb = await PocketBase.start();
    await _useSmtp(pb, smtp);
  });
  tearDownAll(() async {
    await pb.stop();
    await smtp.stop();
  });
  setUp(() => smtp.take());

  Future<String> emailOf(User user) async =>
      (await pb.superuser.view('users', user.id)).json['email'] as String;

  Future<bool> verified(User user) async =>
      (await pb.superuser.view('users', user.id)).json['verified'] as bool;

  Future<int> signIn(String email, String password) async =>
      (await pb.guest.send(
        'POST',
        '/api/collections/users/auth-with-password',
        body: {'identity': email, 'password': password},
      )).status;

  /// Asks for a mail with [request] and returns the link in it.
  Future<Uri> mailed(
    String email,
    String request, {
    String collection = 'users',
  }) async {
    (await pb.guest.send(
      'POST',
      '/api/collections/$collection/$request',
      body: {'email': email},
    )).expectStatus(204);
    // PocketBase sends the mail of a reset after it has answered.
    final deadline = DateTime.now().add(const Duration(seconds: 10));
    while (true) {
      final mails = smtp.take();
      if (mails.isNotEmpty) {
        expect(mails.single.to, [email]);
        // The text part has the link in brackets.
        final links = {
          for (final l in mails.single.links)
            if (l.startsWith('${pb.baseUrl}'))
              l.replaceAll(RegExp(r'\)+$'), ''),
        };
        return Uri.parse(links.single);
      }
      if (DateTime.now().isAfter(deadline)) fail('no mail for $request');
      await Future<void>.delayed(const Duration(milliseconds: 50));
    }
  }

  Future<http.Response> save(Uri link, String password, [String? confirm]) =>
      http.post(
        link,
        body: {'password': password, 'passwordConfirm': confirm ?? password},
      );

  group('password reset', () {
    test('the mail leads to a page that sets a new password', () async {
      final user = await pb.signUp();
      final email = await emailOf(user);
      final link = await mailed(email, 'request-password-reset');
      expect(link.origin, pb.baseUrl.origin);
      expect(link.path, startsWith('/reset-password/'));

      final page = await http.get(link);
      expect(page.statusCode, 200);
      expect(page.body, contains(email));
      expect(page.headers['content-security-policy'], contains("'none'"));
      expect(page.headers['cache-control'], 'no-store');
      expect(page.headers['referrer-policy'], 'no-referrer');
      // Opening the page alone changes nothing.
      expect(await signIn(email, 'password-123'), 200);

      expect((await save(link, 'new-password-456')).statusCode, 200);
      expect(await signIn(email, 'password-123'), 400);
      expect(await signIn(email, 'new-password-456'), 200);
      // The old session has ended, and the address is confirmed.
      expect(
        (await user.send('POST', '/api/collections/users/auth-refresh')).status,
        401,
      );
      expect(await verified(user), isTrue);

      // The link works once.
      expect((await http.get(link)).statusCode, 410);
      expect((await save(link, 'third-password-789')).statusCode, 410);
      expect(await signIn(email, 'new-password-456'), 200);
    });

    test('a refused password changes nothing and keeps the link', () async {
      final email = await emailOf(await pb.signUp());
      final link = await mailed(email, 'request-password-reset');
      for (final (password, confirm) in [
        ('short', 'short'),
        ('', ''),
        ('x' * 72, 'x' * 72),
        ('new-password-456', 'new-password-457'),
      ]) {
        final r = await save(link, password, confirm);
        expect(r.statusCode, 400, reason: password);
        expect(r.body, contains('class="error"'));
      }
      expect(await signIn(email, 'password-123'), 200);
      // Digits only stay the text that was typed.
      expect((await save(link, '0123456789')).statusCode, 200);
      expect(await signIn(email, '0123456789'), 200);
    });

    test('other tokens are refused', () async {
      final user = await pb.signUp();
      final email = await emailOf(user);
      final verification = await mailed(email, 'request-verification');
      final superuser = await mailed(
        PocketBase.superuserEmail,
        'request-password-reset',
        collection: '_superusers',
      );
      // Superusers keep PocketBase's page in the admin UI.
      expect(superuser.path, '/_/');
      for (final token in [
        'nonsense',
        user.token,
        verification.pathSegments.last,
        superuser.fragment.split('/').last,
      ]) {
        final link = pb.baseUrl.resolve('/reset-password/$token');
        expect((await http.get(link)).statusCode, 410);
        expect((await save(link, 'new-password-456')).statusCode, 410);
      }
      expect(await signIn(email, 'password-123'), 200);
      (await pb.guest.send(
        'POST',
        '/api/collections/_superusers/auth-with-password',
        body: {
          'identity': PocketBase.superuserEmail,
          'password': PocketBase.superuserPassword,
        },
      )).expectStatus(200);
    });
  });

  group('confirming the address', () {
    test('the mail leads to a page whose button confirms', () async {
      final user = await pb.signUp();
      final email = await emailOf(user);
      final link = await mailed(email, 'request-verification');
      expect(link.origin, pb.baseUrl.origin);
      expect(link.path, startsWith('/confirm-email/'));

      final page = await http.get(link);
      expect(page.statusCode, 200);
      expect(page.body, contains(email));
      expect(await verified(user), isFalse);

      expect((await http.post(link)).statusCode, 200);
      expect(await verified(user), isTrue);
      // Opened again, it says so.
      final again = await http.get(link);
      expect(again.statusCode, 200);
      expect(again.body, isNot(contains('<form')));
    });

    test('other tokens are refused', () async {
      final user = await pb.signUp();
      final reset = await mailed(await emailOf(user), 'request-password-reset');
      for (final token in ['x', user.token, reset.pathSegments.last]) {
        final link = pb.baseUrl.resolve('/confirm-email/$token');
        expect((await http.get(link)).statusCode, 410);
        expect((await http.post(link)).statusCode, 410);
      }
      expect(await verified(user), isFalse);
    });
  });

  test('the pages speak the language of the browser', () async {
    for (final (accept, lang) in [
      ('de-CH,de;q=0.9', 'de'),
      ('en-US', 'en'),
      ('fr', 'fr'),
      ('it', 'it'),
      ('es', 'es'),
      ('pt-BR', 'pt'),
      ('ja, it;q=0.5', 'it'),
      ('ja', 'en'),
    ]) {
      for (final page in ['reset-password', 'confirm-email']) {
        final r = await http.get(
          pb.baseUrl.resolve('/$page/x'),
          headers: {'accept-language': accept},
        );
        expect(r.body, contains('<html lang="$lang">'), reason: accept);
        expect(r.body, isNot(contains('undefined')));
      }
    }
  });

  test('the request log does not keep the tokens', () async {
    final email = await emailOf(await pb.signUp());
    final reset = await mailed(email, 'request-password-reset');
    final confirm = await mailed(email, 'request-verification');
    await http.get(confirm);
    await http.post(confirm);
    await http.get(reset);
    await save(reset, 'new-password-456');

    Future<List<dynamic>> logsWithUrl(String part) async {
      final r = await pb.superuser.send(
        'GET',
        '/api/logs?perPage=200&filter=${Uri.encodeQueryComponent("data.url~'$part'")}',
      );
      r.expectStatus(200);
      return r.json['items'] as List;
    }

    final deadline = DateTime.now().add(const Duration(seconds: 15));
    while ((await logsWithUrl('/reset-password/REDACTED')).length < 2 ||
        (await logsWithUrl('/confirm-email/REDACTED')).length < 2) {
      if (DateTime.now().isAfter(deadline)) fail('the log was not written');
      await Future<void>.delayed(const Duration(milliseconds: 250));
    }
    expect(await logsWithUrl(reset.pathSegments.last), isEmpty);
    expect(await logsWithUrl(confirm.pathSegments.last), isEmpty);
  });

  test('an existing server gets the links, changed texts stay', () async {
    const migration = '1798400000_account_mail_links.js';
    expect(File('pb_migrations/$migration').existsSync(), isTrue);
    var server = await PocketBase.start(migrationsBefore: migration);
    addTearDown(() => server.stop());
    (await server.superuser.send(
      'PATCH',
      '/api/collections/users',
      body: {
        'resetPasswordTemplate': {
          'subject': 'Neues Passwort',
          'body': 'Hallo: {APP_URL}/_/#/auth/confirm-password-reset/{TOKEN}',
        },
      },
    )).expectStatus(200);

    server = await server.upgrade();
    Future<Map<String, dynamic>> users() async =>
        (await server.superuser.send('GET', '/api/collections/users')).json;
    var c = await users();
    expect(c['resetPasswordTemplate'], {
      'subject': 'Neues Passwort',
      'body': 'Hallo: {APP_URL}/reset-password/{TOKEN}',
    });
    expect(
      (c['verificationTemplate'] as Map)['body'],
      contains('"{APP_URL}/confirm-email/{TOKEN}"'),
    );

    server = await server.downgrade(migration);
    c = await users();
    expect(
      (c['resetPasswordTemplate'] as Map)['body'],
      'Hallo: {APP_URL}/_/#/auth/confirm-password-reset/{TOKEN}',
    );
  });
}
