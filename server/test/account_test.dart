// The person's own account (pb_hooks/lib/account.js): signing out
// everywhere and the person's data.
import 'dart:convert';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

void main() {
  late PocketBase pb;
  setUpAll(() async => pb = await PocketBase.start());
  tearDownAll(() => pb.stop());

  test(
    'signing out everywhere ends every session of this person only',
    () async {
      final f = await BandFixture.create(pb);
      final second = await signIn(pb, f.member);
      Future<int> refresh(Client c) async =>
          (await c.send('POST', '/api/collections/users/auth-refresh')).status;
      expect(await refresh(second), 200);
      const path = '/api/ssc/account/sign-out-everywhere';
      expect((await pb.guest.send('POST', path)).status, 401);
      expect((await pb.superuser.send('POST', path)).status, 403);
      (await f.member.send('POST', path)).expectStatus(204);
      expect(await refresh(f.member), 401);
      expect(await refresh(second), 401);
      expect(await refresh(f.admin), 200);
      // The password is still the same.
      expect(await refresh(await signIn(pb, f.member)), 200);
    },
  );

  test('everybody gets their own data and nobody else gets them', () async {
    final f = await BandFixture.create(pb);
    final song = await f.createSong(f.admin, title: 'Lied der Leitung');
    (await f.member.post('annotations', {
      'id': uuid(),
      'user': f.member.id,
      'song': song['id'],
      'data': {'text': 'Meine Notiz'},
    })).expectStatus(200);
    (await f.admin.post('annotations', {
      'id': uuid(),
      'user': f.admin.id,
      'song': song['id'],
      'data': {'text': 'Notiz der Leitung'},
    })).expectStatus(200);
    final pdf = await f.member.postMultipart(
      'personal_attachments',
      {
        'id': uuid(),
        'user': f.member.id,
        'organization': f.orgId,
        'song': song['id'] as String,
        'name': 'Meine Stimme',
      },
      fileField: 'file',
      bytes: utf8.encode(
        '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
      ),
      filename: 'stimme.pdf',
      contentType: 'application/pdf',
    );
    pdf.expectStatus(200);

    final r = await f.member.send('GET', '/api/ssc/account/data');
    r.expectStatus(200);
    final json = r.json;
    expect((json['account'] as Map)['email'], endsWith('@songsetcentral.test'));
    expect(
      (json['organizations'] as List).single,
      containsPair('name', 'The Band'),
    );
    expect((json['groups'] as List).single, containsPair('role', 'member'));
    expect(r.raw.body, contains('Meine Notiz'));
    final file = (json['files'] as List).single as Map;
    expect(file['name'], 'Meine Stimme');
    final token = await f.member.send('POST', '/api/files/token');
    final download = await f.member.send(
      'GET',
      '${file['path']}?token=${token.json['token']}',
    );
    download.expectStatus(200);

    // Nothing of others and nothing internal.
    for (final secret in [
      'Notiz der Leitung',
      'Lied der Leitung',
      'Admin',
      'tokenKey',
      'acc_orgs',
      'password',
    ]) {
      expect(r.raw.body, isNot(contains(secret)), reason: secret);
    }
    // What somebody made for the group is listed, without its text.
    final admin = await f.admin.send('GET', '/api/ssc/account/data');
    final made = (admin.json['contributions'] as List)
        .cast<Map<String, dynamic>>();
    expect(
      made
          .where((c) => c['collection'] == 'songs' && c['as'] == 'created_by')
          .single['title'],
      'Lied der Leitung',
    );
    expect(admin.raw.body, isNot(contains('Hello')));
    expect((await pb.guest.send('GET', '/api/ssc/account/data')).status, 401);
    expect(
      (await pb.superuser.send('GET', '/api/ssc/account/data')).status,
      403,
    );
  });
}
