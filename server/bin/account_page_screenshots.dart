// Renders the page that sets a new password (ADR-0016, issue #1801) for the
// website: the link of a real mail from a real server, shot by a headless
// Chromium. Run through tool/account-page-screenshots.sh.
//
// Usage (in server/): dart run bin/account_page_screenshots.dart <out dir> <chromium>
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:setding_server/fake_smtp.dart';
import 'package:setding_server/pocketbase_harness.dart';

Future<void> main(List<String> args) async {
  final [outDir, chromium] = args;
  final smtp = await FakeSmtp.start();
  final pb = await PocketBase.start();
  try {
    await _shoot(pb, smtp, outDir, chromium);
  } finally {
    await pb.stop();
    await smtp.stop();
  }
}

Future<void> _shoot(
  PocketBase pb,
  FakeSmtp smtp,
  String outDir,
  String chromium,
) async {
  (await pb.superuser.send(
    'PATCH',
    '/api/settings',
    body: {
      'meta': {
        'appURL': '${pb.baseUrl}',
        'senderName': 'setDING',
        'senderAddress': 'noreply@example.org',
      },
      'smtp': {
        'enabled': true,
        'host': '127.0.0.1',
        'port': smtp.port,
        'tls': false,
      },
    },
  )).expectStatus(200);
  const email = 'anna@example.org';
  (await pb.superuser.post('users', {
    'email': email,
    'password': 'password-123',
    'passwordConfirm': 'password-123',
    'first_name': 'Anna',
    'last_name': 'Muster',
  })).expectStatus(200);
  (await pb.guest.send(
    'POST',
    '/api/collections/users/request-password-reset',
    body: {'email': email},
  )).expectStatus(204);

  // The mail is sent after the request was answered.
  var mails = smtp.take();
  for (var i = 0; mails.isEmpty && i < 100; i++) {
    await Future<void>.delayed(const Duration(milliseconds: 100));
    mails = smtp.take();
  }
  final link = mails.single.links.firstWhere(
    (l) => l.contains('/reset-password/') && !l.endsWith(')'),
  );

  final dir = await Directory.systemTemp.createTemp('setding-page-');
  try {
    for (final (name, lang) in [
      ('reset_password_page', 'en'),
      ('reset_password_page_de', 'de'),
    ]) {
      // The page as a file: the language comes from a request header.
      final page = await http.get(
        Uri.parse(link),
        headers: {'accept-language': lang},
      );
      final file = File('${dir.path}/$name.html')
        ..writeAsBytesSync(page.bodyBytes);
      final result = await Process.run(chromium, [
        '--headless',
        '--disable-gpu',
        '--hide-scrollbars',
        '--user-data-dir=${dir.path}/profile',
        '--window-size=640,620',
        '--screenshot=$outDir/$name.png',
        file.uri.toString(),
      ]);
      if (result.exitCode != 0) {
        throw StateError('chromium failed: ${result.stderr}');
      }
      stdout.writeln('$outDir/$name.png');
    }
  } finally {
    await dir.delete(recursive: true);
  }
}
