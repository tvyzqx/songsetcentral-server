import 'package:songsetcentral_server/fake_smtp.dart';
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// "Report content" and what the operator does with it
/// (pb_hooks/lib/content_reports.js).
void main() {
  late PocketBase pb;
  late BandFixture f;
  late String song;
  setUp(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    song = (await f.createSong(f.admin, title: 'Fremdes Lied'))['id'] as String;
    // Everybody in the group sees it.
    (await f.admin.post('song_shares', {
      'organization': f.orgId,
      'band': f.id,
      'song': song,
    }));
  });
  tearDown(() => pb.stop());

  Future<Response> report(
    Client c, {
    String? record,
    String collection = 'songs',
    String reason = 'copyright',
    String comment = 'Das ist von mir.',
  }) => c.send(
    'POST',
    '/api/ssc/content-reports',
    body: {
      'collection': collection,
      'record': record ?? song,
      'reason': reason,
      'comment': comment,
    },
  );
  Future<Response> decide(
    Client c,
    Object? id,
    String decision, [
    String note = '',
  ]) => c.send(
    'POST',
    '/api/ssc/operator/report',
    body: {'id': id, 'decision': decision, 'note': note},
  );
  Future<List<Map<String, dynamic>>> reports() async =>
      ((await pb.superuser.send(
                'GET',
                '/api/ssc/operator/reports',
              )).json['reports']
              as List)
          .cast();
  Future<Map<String, dynamic>> songNow() async =>
      (await pb.superuser.view('songs', song)).json;
  String code(Response r) =>
      ((r.json['data'] as Map).values.single as Map)['code'] as String;

  test(
    'only who sees it can report it, and only operators see reports',
    () async {
      (await report(f.outsider)).expectStatus(404);
      expect((await report(pb.guest)).status, 401);
      expect(code(await report(f.member, reason: 'x')), 'invalid_reason');
      expect(code(await report(f.member, comment: ' ')), 'validation_required');
      expect(
        code(await report(f.member, collection: 'users', record: f.admin.id)),
        'invalid_collection',
      );
      (await report(f.member, record: 'gibt-es-nicht')).expectStatus(404);
      expect(await reports(), isEmpty);

      final first = await report(f.member);
      first.expectStatus(200);
      expect(
        (await report(f.member)).json['id'],
        first.json['id'],
        reason: 'the same once',
      );
      final r = (await reports()).single;
      expect(r['title'], 'Fremdes Lied');
      expect((r['reporter'] as Map)['email'], isNotEmpty);
      expect((r['status'], r['content']), ('open', 'there'));
      final status = await pb.superuser.send('GET', '/api/ssc/operator/status');
      expect(status.json['openReports'], 1);

      for (final c in <Client>[f.admin, f.member, f.outsider, pb.guest]) {
        expect(
          (await c.send('GET', '/api/ssc/operator/reports')).status,
          anyOf(401, 403),
        );
        expect((await decide(c, r['id'], 'block')).status, anyOf(401, 403));
        expect(
          (await c.send(
            'GET',
            '/api/collections/content_reports/records',
          )).status,
          isNot(200),
        );
        expect(
          (await c.post('content_reports', {
            'collection': 'songs',
            'record': song,
          })).status,
          isNot(200),
        );
      }
      expect((await songNow())['deleted'], isFalse);
    },
  );

  test(
    'blocked content is gone, the group cannot bring it back, the operator can',
    () async {
      final id = (await report(f.member)).json['id'];
      expect(code(await decide(pb.superuser, id, 'restore')), 'not_blocked');
      expect(code(await decide(pb.superuser, id, 'x')), 'invalid_decision');
      (await decide(pb.superuser, id, 'block', 'geprüft')).expectStatus(200);
      var now = await songNow();
      expect(now['deleted'], isTrue);
      expect(now['deleted_at'], isNotEmpty);
      // In the log of the organization, as the operator's doing.
      final log = await pb.superuser.list(
        'audit_log',
        filter: 'action = "deleted"',
      );
      expect((log.single['details'] as Map)['operator'], isTrue);

      final back = await f.admin.patch('songs', song, {
        'deleted': false,
        'revision': now['revision'],
      });
      back.expectStatus(403);
      expect(code(back), 'blocked');
      expect((await songNow())['deleted'], isTrue);
      expect(code(await decide(pb.superuser, id, 'close')), 'still_blocked');

      (await decide(pb.superuser, id, 'restore')).expectStatus(200);
      now = await songNow();
      expect((now['deleted'], now['deleted_at']), (false, ''));
      final r = (await reports()).single;
      expect((r['status'], r['note']), ('restored', 'geprüft'));
      expect(code(await decide(pb.superuser, id, 'block')), 'finished');

      // Afterwards the group's trash works as always.
      (await f.admin.patch('songs', song, {
        'deleted': true,
        'revision': now['revision'],
      })).expectStatus(200);
      now = await songNow();
      (await f.admin.patch('songs', song, {
        'deleted': false,
        'revision': now['revision'],
      })).expectStatus(200);
    },
  );

  test('a decision counts for all reports of the same content', () async {
    final a = (await report(f.member)).json['id'];
    final b = (await report(f.admin, reason: 'other')).json['id'];
    expect(a, isNot(b));
    (await decide(pb.superuser, a, 'block')).expectStatus(200);
    expect((await reports()).map((r) => r['status']).toSet(), {'blocked'});
    (await decide(pb.superuser, b, 'delete')).expectStatus(200);
    expect((await reports()).map((r) => r['status']).toSet(), {'deleted'});
    expect((await reports()).first['content'], 'gone');
    final now = await songNow();
    expect((now['deleted'], now['purged'], now['chordpro']), (true, true, ''));
  });

  test('what the group had deleted itself stays in its trash', () async {
    final id = (await report(f.member)).json['id'];
    final now = await songNow();
    (await f.admin.patch('songs', song, {
      'deleted': true,
      'revision': now['revision'],
    })).expectStatus(200);
    (await decide(pb.superuser, id, 'block')).expectStatus(200);
    (await decide(pb.superuser, id, 'restore')).expectStatus(200);
    expect((await songNow())['deleted'], isTrue);
  });

  test('posts can be reported, too; the report outlives the account', () async {
    final post = await f.admin.post('posts', {
      'band': f.id,
      'title': 'Ansage',
      'body': 'Text',
    });
    post.expectStatus(200);
    final id = (await report(
      f.member,
      collection: 'posts',
      record: post.json['id'] as String,
      reason: 'illegal',
    )).json['id'];
    expect((await reports()).single['band'], 'The Band');
    (await decide(pb.superuser, id, 'delete')).expectStatus(200);
    final gone = (await pb.superuser.view(
      'posts',
      post.json['id'] as String,
    )).json;
    expect((gone['purged'], gone['body']), (true, ''));
    (await pb.superuser.send(
      'DELETE',
      '/api/collections/users/records/${f.member.id}',
    )).expectStatus(204);
    expect((await reports()).single['reporter'], isNull);
  });

  test('no more than 20 reports a day', () async {
    for (var i = 0; i < 20; i++) {
      final other =
          (await f.createSong(f.admin, title: 'Lied $i'))['id'] as String;
      (await report(f.admin, record: other)).expectStatus(200);
    }
    (await report(f.admin)).expectStatus(429);
  });

  test('the operator gets a mail without the title', () async {
    final smtp = await FakeSmtp.start();
    addTearDown(smtp.stop);
    final mailing = await PocketBase.start(
      environment: {
        'SSC_SMTP_HOST': '127.0.0.1',
        'SSC_SMTP_PORT': '${smtp.port}',
        'SSC_MAIL_FROM': 'zentrale@example.org',
        'SSC_OPERATOR_CONTACT': 'betreiber@example.org',
      },
    );
    addTearDown(mailing.stop);
    final g = await BandFixture.create(mailing);
    final s = (await g.createSong(g.admin, title: 'Geheimer Titel'))['id'];
    Future<Response> send() => g.admin.send(
      'POST',
      '/api/ssc/content-reports',
      body: {
        'collection': 'songs',
        'record': s,
        'reason': 'copyright',
        'comment': 'x',
      },
    );
    smtp.mails.clear();
    (await send()).expectStatus(200);
    final mail = smtp.mails.single;
    expect('${mail.to}', contains('betreiber@example.org'));
    expect(
      mail.text,
      allOf(contains('/operator#reports'), isNot(contains('Geheimer'))),
    );
  });
}
