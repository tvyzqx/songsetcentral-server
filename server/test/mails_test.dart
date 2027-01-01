// Mails about an account (pb_hooks/lib/mails.js): texts in five languages,
// and another try when the mail server does not take one. Only against a
// mail server inside the test.
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:songsetcentral_server/fake_smtp.dart';
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

Future<String> _sql(PocketBase pb, String text) async {
  final r = await Process.run('sqlite3', ['${pb.dataDir}/data.db', text]);
  expect(r.exitCode, 0, reason: '${r.stderr}');
  return (r.stdout as String).trim();
}

void main() {
  late PocketBase pb;
  late FakeSmtp smtp;

  setUpAll(() async {
    smtp = await FakeSmtp.start();
    pb = await PocketBase.start(
      environment: {
        'SSC_URL': 'https://chor.example.org',
        'SSC_SMTP_HOST': '127.0.0.1',
        'SSC_SMTP_PORT': '${smtp.port}',
        'SSC_MAIL_FROM': 'chor@example.org',
      },
    );
  });
  tearDownAll(() async {
    await pb.stop();
    await smtp.stop();
  });
  setUp(() {
    smtp.take();
    smtp.refuse = false;
  });

  Future<Mail> mail() async {
    for (var i = 0; i < 200; i++) {
      final mails = smtp.take();
      if (mails.isNotEmpty) return mails.single;
      await Future<void>.delayed(const Duration(milliseconds: 50));
    }
    fail('no mail came');
  }

  Future<void> ask(User user, {String? language}) async {
    final email = (await pb.superuser.view('users', user.id)).json['email'];
    (await pb.guest.send(
      'POST',
      '/api/collections/users/request-password-reset',
      body: {'email': email},
      headers: {'accept-language': ?language},
    )).expectStatus(204);
  }

  Future<void> run(String cron) async =>
      (await pb.superuser.send('POST', '/api/crons/$cron')).expectStatus(204);

  test('are in the language of the browser, otherwise in both', () async {
    final user = await pb.signUp('Anna');
    await ask(user, language: 'de-DE,de;q=0.9');
    final german = await mail();
    expect(german.subject, 'Neues Passwort für Songvelope');
    expect(german.text, contains('Hallo Anna,'));
    expect(german.text, contains('Der Link gilt 30 Minuten.'));
    expect(german.text, isNot(contains('Hello')));
    expect(german.text, contains('https://chor.example.org/reset-password/'));

    final other = await pb.signUp('Bert');
    await ask(other);
    final both = await mail();
    expect(both.subject, contains('New password for Songvelope'));
    expect(both.text, contains('Hallo Bert,'));
    expect(both.text, contains('Hello Bert,'));
  });

  test('speak Spanish, French and Italian, too', () async {
    for (final (language, subject, hello, minutes) in [
      ('es-MX,es;q=0.9', 'Nueva contraseña para Songvelope', 'Hola, Eva:', '30 minutos'),
      ('fr-FR', 'Nouveau mot de passe pour Songvelope', 'Bonjour Eva,', '30 minutes'),
      ('it', 'Nuova password per Songvelope', 'Ciao Eva,', '30 minuti'),
    ]) {
      await ask(await pb.signUp('Eva'), language: language);
      final m = await mail();
      expect(m.subject, subject);
      expect(m.text, contains(hello));
      expect(m.text, contains(minutes));
      expect(m.text, isNot(contains('Hallo')));
    }
  });

  test('a name cannot put anything else into the mail', () async {
    final user = await pb.signUp('<a href="https://boese.example">Klick</a>');
    (await pb.superuser.patch('users', user.id, {
      'first_name': '<a href="https://boese.example">Klick</a>',
    })).expectStatus(200);
    await ask(user, language: 'en');
    final m = await mail();
    // In the HTML part it is text; the other part is text anyway.
    final html = m.text.substring(m.text.indexOf('<!doctype'));
    expect(html, isNot(contains('<a href="https://boese')));
    expect(html, contains('&lt;a href='));
  });

  test('a mail the server refuses is sent later with a new, working link, '
      'and nothing secret is stored', () async {
    final user = await pb.signUp('Carla');
    smtp.refuse = true;
    await ask(user, language: 'de');
    var row = '';
    for (var i = 0; i < 100 && row.isEmpty; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 50));
      row = await _sql(
        pb,
        "SELECT kind, tries FROM ssc_mail_queue WHERE user = '${user.id}'",
      );
    }
    expect(row, 'passwordReset|0');
    final state = await _sql(
      pb,
      "SELECT value FROM ssc_state WHERE key = 'mail'",
    );
    expect(state, contains('"error"'));
    expect(state, isNot(contains('@')));

    // Not due yet: nothing happens. Due but still broken: it waits longer.
    await run('ssc_mail_retry');
    expect(await _sql(pb, 'SELECT tries FROM ssc_mail_queue'), '0');
    await _sql(pb, 'UPDATE ssc_mail_queue SET next = 0');
    await run('ssc_mail_retry');
    for (var i = 0; i < 100; i++) {
      if (await _sql(pb, 'SELECT tries FROM ssc_mail_queue') == '1') break;
      await Future<void>.delayed(const Duration(milliseconds: 50));
    }
    expect(await _sql(pb, 'SELECT tries FROM ssc_mail_queue'), '1');

    smtp.refuse = false;
    await _sql(pb, 'UPDATE ssc_mail_queue SET next = 0');
    await run('ssc_mail_retry');
    final m = await mail();
    expect(m.subject, 'Neues Passwort für Songvelope');
    final link = m.links.firstWhere((l) => l.contains('/reset-password/'));
    final page = await http.get(
      pb.baseUrl.resolve(Uri.parse(link.replaceAll(RegExp(r'\)+$'), '')).path),
    );
    expect(page.statusCode, 200);
    expect(await _sql(pb, 'SELECT COUNT(*) FROM ssc_mail_queue'), '0');
  });

  test(
    'a waiting mail is dropped when the account is gone, and after a day',
    () async {
      final gone = await pb.signUp('Dora');
      final old = await pb.signUp('Emil');
      for (final u in [gone, old]) {
        final email = (await pb.superuser.view('users', u.id)).json['email'];
        await _sql(
          pb,
          'INSERT INTO ssc_mail_queue VALUES '
          "('passwordReset', '${u.id}', '$email', 3, ${u == old ? 1 : 'unixepoch()'}, 0)",
        );
      }
      (await pb.superuser.delete('users', gone.id)).expectStatus(204);
      smtp.refuse = true;
      await run('ssc_mail_retry');
      for (var i = 0; i < 100; i++) {
        if (await _sql(pb, 'SELECT COUNT(*) FROM ssc_mail_queue') == '0') break;
        await Future<void>.delayed(const Duration(milliseconds: 50));
      }
      expect(await _sql(pb, 'SELECT COUNT(*) FROM ssc_mail_queue'), '0');
      expect(smtp.take(), isEmpty);
    },
  );

  test('a text the operator wrote stays', () async {
    final users = await pb.superuser.send('GET', '/api/collections/users');
    final template = users.json['resetPasswordTemplate'] as Map;
    (await pb.superuser.send(
      'PATCH',
      '/api/collections/users',
      body: {
        'resetPasswordTemplate': {
          'subject': 'Chor: Passwort',
          'body': '<p>Unser Text {APP_URL}/reset-password/{TOKEN}</p>',
        },
      },
    )).expectStatus(200);
    addTearDown(
      () => pb.superuser.send(
        'PATCH',
        '/api/collections/users',
        body: {'resetPasswordTemplate': template},
      ),
    );
    await ask(await pb.signUp('Frida'), language: 'de');
    expect((await mail()).subject, 'Chor: Passwort');
  });

  test('a sign-in from a new device is reported in both languages', () async {
    final user = await pb.signUp('Gerd');
    final email = (await pb.superuser.view('users', user.id)).json['email'];
    (await pb.guest.send(
      'POST',
      '/api/collections/users/auth-with-password',
      body: {'identity': email, 'password': 'password-123'},
      headers: {'user-agent': 'Neues Geraet', 'accept-language': 'ja'},
    )).expectStatus(200);
    final m = await mail();
    expect(m.subject, contains('Neue Anmeldung bei Songvelope'));
    expect(m.text, contains('https://chor.example.org/account'));
  });
}
