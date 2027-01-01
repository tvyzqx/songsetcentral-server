import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

/// The operator's legal notice, privacy policy and terms of use: as addresses
/// (SSC_IMPRINT_URL, SSC_PRIVACY_URL, SSC_TERMS_URL) or written at /operator.
void main() {
  const imprint = 'https://example.org/impressum?a=1&b=2';
  const privacy = 'https://example.org/datenschutz';
  const pages = ['/invite/not-a-token', '/reset-password/not-a-token'];

  test('the links are public and on every page', () async {
    final pb = await PocketBase.start(
      environment: {
        'SSC_IMPRINT_URL': ' $imprint ',
        'SSC_PRIVACY_URL': privacy,
      },
    );
    addTearDown(pb.stop);
    final config = await pb.guest.send('GET', '/api/ssc/config');
    config.expectStatus(200);
    expect(config.json['imprintUrl'], imprint);
    expect(config.json['privacyUrl'], privacy);
    for (final path in pages) {
      for (final (lang, labels) in [
        ('de-DE,de;q=0.9', ['Impressum', 'Datenschutz']),
        ('en', ['Legal notice', 'Privacy policy']),
      ]) {
        final r = await pb.guest.send(
          'GET',
          path,
          headers: {'accept-language': lang},
        );
        expect(
          r.raw.body,
          contains(
            '<a href="https://example.org/impressum?a=1&amp;b=2">${labels[0]}</a>',
          ),
          reason: '$path $lang',
        );
        expect(r.raw.body, contains('<a href="$privacy">${labels[1]}</a>'));
      }
    }
  });

  test('without the settings there are no links', () async {
    final pb = await PocketBase.start();
    addTearDown(pb.stop);
    final config = await pb.guest.send('GET', '/api/ssc/config');
    expect(config.json, isNot(contains('imprintUrl')));
    expect(config.json, isNot(contains('privacyUrl')));
    for (final path in pages) {
      final r = await pb.guest.send('GET', path);
      expect(r.raw.body, isNot(contains('<footer')), reason: path);
    }
  });

  test('anything but a web address is ignored', () async {
    for (final bad in [
      'javascript:alert(1)',
      'example.org/impressum',
      'https://anna:geheim@example.org/',
      'https://example.org/"><script>',
      'https://example.org/a b',
    ]) {
      final pb = await PocketBase.start(
        environment: {'SSC_IMPRINT_URL': bad, 'SSC_PRIVACY_URL': privacy},
      );
      try {
        final config = await pb.guest.send('GET', '/api/ssc/config');
        expect(config.json, isNot(contains('imprintUrl')), reason: bad);
        expect(config.json['privacyUrl'], privacy, reason: bad);
      } finally {
        await pb.stop();
      }
    }
  });

  Future<Response> save(Client c, Map<String, dynamic> body) =>
      c.send('POST', '/api/ssc/operator/legal', body: body);
  Future<Map<String, dynamic>> documents(PocketBase pb) async =>
      (await pb.guest.send('GET', '/api/ssc/legal')).json;

  test(
    'texts written on the server replace the address and reach the app',
    () async {
      final pb = await PocketBase.start(
        environment: {'SSC_PRIVACY_URL': privacy},
      );
      addTearDown(pb.stop);
      expect((await documents(pb)).keys, ['privacy']);
      expect((await documents(pb))['privacy'], isNot(contains('texts')));
      final before = await pb.superuser.send('GET', '/api/ssc/operator/status');
      expect((before.json['legal'] as Map)['missing'], ['imprint', 'terms']);

      (await save(pb.superuser, {
        'kind': 'privacy',
        'de':
            '# Wer\r\n<b>Ich</b>, ich@example.org\r\n\r\n- eins\n- https://example.org/x.',
        'en': '',
      })).expectStatus(200);
      final doc = (await documents(pb))['privacy'] as Map;
      expect((doc['texts'] as Map).keys, ['de']);
      expect(doc['url'], endsWith('/legal/privacy'));
      final config = await pb.guest.send('GET', '/api/ssc/config');
      expect(
        config.json['privacyUrl'],
        doc['url'],
        reason: 'older apps open the page',
      );

      // English asked, only German there: the German text, nothing as HTML.
      final page = await pb.guest.send(
        'GET',
        '/legal/privacy',
        headers: {'accept-language': 'en'},
      );
      page.expectStatus(200);
      expect(page.raw.body, contains('<html lang="de">'));
      expect(page.raw.body, contains('Angaben des Betreibers dieser Zentrale'));
      expect(page.raw.body, contains('<h2>Wer</h2>'));
      expect(
        page.raw.body,
        contains('&lt;b&gt;Ich&lt;/b&gt;, <a href="mailto:ich@example.org">'),
      );
      expect(
        page.raw.body,
        contains(
          '<li>eins</li><li><a href="https://example.org/x">https://example.org/x</a>.</li>',
        ),
      );
      expect(
        page.raw.headers['content-security-policy'],
        contains("default-src 'none'"),
      );
      (await pb.guest.send('GET', '/legal/terms')).expectStatus(404);
      (await pb.guest.send('GET', '/legal/other')).expectStatus(404);

      // Taken away again: the address counts.
      (await save(pb.superuser, {
        'kind': 'privacy',
        'de': ' ',
        'en': '',
      })).expectStatus(200);
      expect(((await documents(pb))['privacy'] as Map)['url'], privacy);
    },
  );

  test('the operator text stays as written, the page around it speaks the '
      'language of the browser', () async {
    final pb = await PocketBase.start();
    addTearDown(pb.stop);
    Future<String> page(String lang, {String query = ''}) async =>
        (await pb.guest.send(
          'GET',
          '/legal/privacy$query',
          headers: {'accept-language': lang},
        )).raw.body;
    (await save(pb.superuser, {
      'kind': 'privacy',
      'de': 'Deutscher Wortlaut',
      'en': '',
    })).expectStatus(200);
    final fr = await page('fr-FR');
    expect(fr, contains('<html lang="fr">'));
    expect(fr, contains('<h1>Confidentialité</h1>'));
    expect(fr, contains("Informations de l'exploitant de ce serveur"));
    expect(fr, contains('<div lang="de"><p>Deutscher Wortlaut</p></div>'));

    // With both texts, people who read neither German nor English get English.
    (await save(pb.superuser, {
      'kind': 'privacy',
      'de': 'Deutscher Wortlaut',
      'en': 'English wording',
    })).expectStatus(200);
    for (final (lang, title) in [
      ('es', 'Privacidad'),
      ('fr', 'Confidentialité'),
      ('it', 'Privacy'),
    ]) {
      final body = await page(lang);
      expect(body, contains('<h1>$title</h1>'), reason: lang);
      expect(body, contains('<div lang="en"><p>English wording</p></div>'));
      expect(body, contains('?lang=de" lang="de">Deutsch</a>'));
    }
    expect(await page('es', query: '?lang=de'), contains('Deutscher Wortlaut'));
    expect(await page('de'), isNot(contains('English wording')));
  });

  test(
    'a text with open placeholders or of an unknown kind is refused',
    () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      for (final (body, code) in [
        ({'kind': 'terms', 'de': 'Von [Name]'}, 'placeholders'),
        ({'kind': 'terms', 'en': 'x' * 40001}, 'too_long'),
        ({'kind': 'other', 'de': 'x'}, 'invalid_kind'),
      ]) {
        final r = await save(pb.superuser, body);
        r.expectStatus(400);
        expect(((r.json['data'] as Map).values.single as Map)['code'], code);
      }
      expect(await documents(pb), isEmpty);
    },
  );

  test(
    'people agree to a wording; another one needs a new agreement',
    () async {
      final pb = await PocketBase.start();
      addTearDown(pb.stop);
      final f = await BandFixture.create(pb);
      const path = '/api/ssc/legal/terms';
      // Nothing to agree to.
      expect((await f.member.send('GET', path)).json, {
        'version': '',
        'accepted': true,
      });
      (await f.member.send(
        'POST',
        path,
        body: {'version': ''},
      )).expectStatus(409);

      for (final c in <Client>[f.admin, f.member, pb.guest]) {
        expect(
          (await save(c, {'kind': 'terms', 'de': 'Meins'})).status,
          anyOf(401, 403),
        );
      }
      expect(await documents(pb), isEmpty);
      (await save(pb.superuser, {
        'kind': 'terms',
        'de': 'Eins',
      })).expectStatus(200);
      final first =
          ((await documents(pb))['terms'] as Map)['version'] as String;
      expect((await f.member.send('GET', path)).json, {
        'version': first,
        'accepted': false,
      });
      (await pb.guest.send('GET', path)).expectStatus(401);
      (await pb.guest.send(
        'POST',
        path,
        body: {'version': first},
      )).expectStatus(401);
      for (var i = 0; i < 2; i++) {
        (await f.member.send(
          'POST',
          path,
          body: {'version': first},
        )).expectStatus(200);
      }
      expect(await pb.superuser.list('terms_acceptances'), hasLength(1));
      expect((await f.member.send('GET', path)).json['accepted'], isTrue);
      expect((await f.admin.send('GET', path)).json['accepted'], isFalse);
      // Nobody reads or writes the records themselves.
      for (final c in <Client>[f.admin, f.member, pb.guest]) {
        expect(
          (await c.send(
            'GET',
            '/api/collections/terms_acceptances/records',
          )).status,
          isNot(200),
        );
        expect(
          (await c.post('terms_acceptances', {
            'user': f.admin.id,
            'version': first,
          })).status,
          isNot(200),
        );
      }
      // It is in what the person can download.
      final data = await f.member.send('GET', '/api/ssc/account/data');
      expect((data.json['records'] as Map)['terms_acceptances'], hasLength(1));

      (await save(pb.superuser, {
        'kind': 'terms',
        'de': 'Zwei',
      })).expectStatus(200);
      expect((await f.member.send('GET', path)).json['accepted'], isFalse);
      final old = await f.member.send('POST', path, body: {'version': first});
      old.expectStatus(409);
      expect(((old.json['data'] as Map)['version'] as Map)['code'], 'outdated');
      // Everything else goes on: older apps cannot ask.
      (await f.member.send(
        'GET',
        '/api/collections/bands/records',
      )).expectStatus(200);
    },
  );
}
