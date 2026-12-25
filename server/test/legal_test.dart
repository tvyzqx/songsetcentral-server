import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

/// The operator's legal notice and privacy policy (SSC_IMPRINT_URL,
/// SSC_PRIVACY_URL) in the config route and on the server's own pages.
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
}
