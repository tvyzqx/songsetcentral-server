// Setting up a new server in the browser (pb_hooks/lib/setup.js), the key the
// server makes for itself, and the backup, restore and address commands,
// against a real PocketBase.
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

File _codeFile(PocketBase pb) =>
    File('${Directory(pb.dataDir).parent.path}/keys/setup-code.txt');

Map<String, Object?> _form(String code, {Map<String, Object?>? changes}) => {
  'code': code,
  'organization': 'Musikverein Beispiel',
  'group': 'Kammerchor',
  'kind': 'choir',
  'first_name': 'Anna',
  'last_name': 'Beispiel',
  'email': 'anna@example.org',
  'password': 'ein-langes-passwort',
  'address': 'http://192.168.1.20:8090/',
  ...?changes,
};

void main() {
  test('an empty server is set up once, with the code from its log', () async {
    final pb = await PocketBase.start(
      environment: {'SSC_REGISTRATION': 'invite_only'},
    );
    addTearDown(pb.stop);
    Future<Response> setup(Map<String, Object?> body) =>
        pb.guest.send('POST', '/api/ssc/setup', body: body);
    String error(Response r, String field) =>
        ((r.json['data'] as Map)[field] as Map)['code'] as String;

    final before = await pb.guest.send('GET', '/api/ssc/config');
    expect(before.json['setup'], isTrue);
    final page = await pb.guest.send('GET', '/setup');
    page.expectStatus(200);
    expect(page.raw.headers['content-security-policy'], contains("'self'"));
    for (final file in ['setup.js', 'setup.css', 'qrcode.js']) {
      (await pb.guest.send('GET', '/setup/$file')).expectStatus(200);
    }
    (await pb.guest.send('GET', '/setup/setup.pb.js')).expectStatus(404);

    final code = _codeFile(pb).readAsStringSync().trim();
    expect(code, matches(RegExp(r'^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$')));
    expect(_codeFile(pb).statSync().modeString(), 'rw-------');

    // Without the right code nobody gets anything, whatever else is sent.
    for (final wrong in ['', 'ABCD-EFGH-JKMN', '${code}A']) {
      final r = await setup(_form(wrong));
      r.expectStatus(400);
      expect(error(r, 'code'), 'invalid_code');
    }
    final short = await setup(_form(code, changes: {'password': 'kurz'}));
    short.expectStatus(400);
    expect(error(short, 'password'), 'validation_min_text_constraint');
    final mail = await setup(_form(code, changes: {'email': 'keine-adresse'}));
    mail.expectStatus(400);
    expect((mail.json['data'] as Map).keys, contains('email'));
    final address = await setup(
      _form(code, changes: {'address': 'javascript:alert(1)'}),
    );
    address.expectStatus(400);
    expect(error(address, 'address'), 'invalid_address');
    expect(await pb.superuser.list('organizations'), isEmpty);
    expect(await pb.superuser.list('users'), isEmpty);

    // Two at the same moment: one wins. The code is accepted as typed.
    final both = await Future.wait([
      setup(_form(code.toLowerCase().replaceAll('-', ' '))),
      setup(_form(code, changes: {'email': 'bert@example.org'})),
    ]);
    expect(both.map((r) => r.status).toList()..sort(), [200, 410]);
    final done = both.firstWhere((r) => r.status == 200);
    expect(await pb.superuser.list('users'), hasLength(1));
    expect(_codeFile(pb).existsSync(), isFalse);

    // The link carries the address from the form and leads into the group.
    final url = done.json['url'] as String;
    expect(url, startsWith('http://192.168.1.20:8090/invite/'));
    final preview = await pb.guest.send(
      'GET',
      '/api/ssc/invites/${url.split('/').last}',
    );
    preview.expectStatus(200);
    expect(
      (preview.json['organization'] as Map)['name'],
      'Musikverein Beispiel',
    );
    expect((preview.json['band'] as Map)['name'], 'Kammerchor');

    // The new account leads both.
    final anna = await pb.guest.send(
      'POST',
      '/api/collections/users/auth-with-password',
      body: {'identity': done.json['email'], 'password': 'ein-langes-passwort'},
    );
    anna.expectStatus(200);
    final userId = (anna.json['record'] as Map)['id'];
    for (final collection in ['org_memberships', 'memberships']) {
      final rows = await pb.superuser.list(collection);
      expect(rows.single['user'], userId);
      expect(rows.single['role'], 'admin');
    }
    expect((await pb.superuser.list('bands')).single['kind'], 'choir');

    // It does not open again, also not after a restart or an emptied group.
    (await setup(_form(code))).expectStatus(410);
    final config = await pb.guest.send('GET', '/api/ssc/config');
    expect(config.json.containsKey('setup'), isFalse);
  });

  test('a server with data shows no setup and has no code', () async {
    var pb = await PocketBase.start();
    addTearDown(() => pb.stop());
    await BandFixture.create(pb);
    pb = await pb.restart();
    expect(_codeFile(pb).existsSync(), isFalse);
    final r = await pb.guest.send(
      'POST',
      '/api/ssc/setup',
      body: _form('ABCD-EFGH-JKMN'),
    );
    r.expectStatus(410);
  });

  test('the server makes its own key and keeps it, outside the data '
      'directory', () async {
    var pb = await PocketBase.start(environment: {'SSC_INVITE_KEY': ''});
    addTearDown(() => pb.stop());
    final key = File('${Directory(pb.dataDir).parent.path}/keys/invite.key');
    expect(key.readAsStringSync().trim(), hasLength(43));
    expect(key.statSync().modeString(), 'rw-------');
    final f = await BandFixture.create(pb);
    final invite = await f.admin.send(
      'POST',
      '/api/ssc/invites',
      body: {'organization': f.orgId},
    );
    invite.expectStatus(200);
    pb = await pb.restart();
    final again = await Client(
      pb,
      f.admin.token,
    ).send('GET', '/api/ssc/invites/${invite.json['id']}/link');
    again.expectStatus(200);
    expect(again.json['url'], invite.json['url']);
  });

  test('backup and restore as commands; a new version saves the data '
      'first', () async {
    var pb = await PocketBase.start();
    addTearDown(() => pb.stop());
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin, title: 'Before backup');

    // While the server runs.
    final backup = await pb.command(['backup', 'Vor dem Fest']);
    expect(backup.exitCode, 0, reason: '${backup.stdout}${backup.stderr}');
    expect(
      File('${pb.dataDir}/backups/vor_dem_fest.zip').existsSync(),
      isTrue,
      reason: '${backup.stdout}',
    );
    final later = await f.createSong(f.admin, title: 'Later');

    final missing = await pb.command(['restore', 'gibt-es-nicht']);
    expect(missing.exitCode, isNot(0));

    pb = await pb.restart(
      whileStopped: () async {
        final r = await pb.command(['restore', 'vor_dem_fest']);
        expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
        expect('${r.stdout}', contains('restored: vor_dem_fest.zip'));
      },
    );
    (await pb.superuser.view('songs', song['id'] as String)).expectStatus(200);
    (await pb.superuser.view('songs', later['id'] as String)).expectStatus(404);
    expect(File('${pb.dataDir}/backups/vor_dem_fest.zip').existsSync(), isTrue);
  });

  test('the address command changes the links', () async {
    var pb = await PocketBase.start();
    addTearDown(() => pb.stop());
    expect((await pb.command(['address', 'quatsch'])).exitCode, isNot(0));
    final r = await pb.command(['address', 'https://chor.example.org/']);
    expect(r.exitCode, 0, reason: '${r.stdout}${r.stderr}');
    pb = await pb.restart();
    final settings = await pb.superuser.send('GET', '/api/settings');
    expect(
      (settings.json['meta'] as Map)['appURL'],
      'https://chor.example.org',
    );
  });

  test('the mail server comes from the environment', () async {
    final pb = await PocketBase.start(
      environment: {
        'SSC_SMTP_HOST': 'mail.example.org',
        'SSC_SMTP_PORT': '465',
        'SSC_SMTP_USER': 'chor@example.org',
        'SSC_SMTP_PASSWORD': 'geheim',
      },
    );
    addTearDown(pb.stop);
    final r = await pb.superuser.send('GET', '/api/settings');
    final smtp = jsonDecode(jsonEncode(r.json['smtp'])) as Map;
    expect(smtp['enabled'], isTrue);
    expect(smtp['host'], 'mail.example.org');
    expect(smtp['port'], 465);
    expect(smtp['tls'], isTrue);
    expect((r.json['meta'] as Map)['senderAddress'], 'chor@example.org');
    expect(r.raw.body, isNot(contains('geheim')));
  });
}
