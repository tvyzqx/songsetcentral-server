// The server speaks five languages, and none of them may fall behind: every
// page, mail and command has each text in all of them, filled in the same way.
// How the texts are written is in docs/SPRACHEN.md of the app.
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

const _languages = ['de', 'en', 'es', 'fr', 'it'];

/// What a function of a text fills in: "v.url", "n".
Set<String> _filled(String code) {
  final head = RegExp(r'^\(?([\w, ]*)\)? =>').firstMatch(code);
  final names = [
    for (final n in (head?.group(1) ?? '').split(','))
      if (n.trim().isNotEmpty) n.trim(),
  ];
  final body = code.substring(head?.end ?? 0);
  return {
    for (final n in names)
      for (final m in RegExp('(?<![\\wà-ÿ."\'])$n((?:\\.\\w+)*)(?![\\wà-ÿ:])').allMatches(body))
        '${names.indexOf(n)}${m.group(1)}',
  };
}

void main() {
  late PocketBase pb;
  late Map<String, Map<String, dynamic>> tables;

  setUpAll(() async {
    pb = await PocketBase.start();
    final dir = Directory.systemTemp.createTempSync('ssc-texts');
    addTearDown(() => dir.deleteSync(recursive: true));
    File('test/support/texts.pb.js').copySync('${dir.path}/texts.pb.js');
    final r = await pb.command(
      ['texts', Directory('pb_hooks').absolute.path],
      hooksDir: dir.path,
    );
    final line = '${r.stdout}'
        .split('\n')
        .firstWhere(
          (l) => l.contains('TEXTS {'),
          orElse: () => fail('${r.stdout}${r.stderr}'),
        );
    tables = {
      for (final MapEntry(:key, :value) in (jsonDecode(
                line.substring(line.indexOf('{')),
              )
              as Map<String, dynamic>)
          .entries)
        key: value as Map<String, dynamic>,
    };
  });
  tearDownAll(() => pb.stop());

  /// (where, language, text or null, code or null) of every text.
  Iterable<(String, String, String?, String?)> texts() sync* {
    for (final MapEntry(key: table, :value) in tables.entries) {
      if (value.containsKey('list')) continue;
      for (final lang in _languages) {
        for (final MapEntry(:key, value: entry)
            in ((value[lang] as Map<String, dynamic>?) ?? const {}).entries) {
          final t = entry as Map<String, dynamic>;
          yield (
            '$table $key',
            lang,
            t['text'] as String?,
            t['code'] as String?,
          );
        }
      }
    }
  }

  test('every table of texts has all languages and the same texts', () {
    // The mails, the calendar, invitations, legal pages, the links in mails,
    // requests, check and diagnose; setup and the pages with their parts.
    expect(tables.keys, hasLength(greaterThan(18)));
    expect(tables.keys, contains('pages/operator.js ERRORS'));
    for (final MapEntry(key: table, :value) in tables.entries) {
      expect(table, isNot(contains('failed')), reason: '$value');
      if (value.containsKey('list')) {
        // What an operator writes stays German and English.
        expect(
          value['list'],
          table == 'lib/legal.js LANGUAGES' ? ['de', 'en'] : _languages,
          reason: table,
        );
        continue;
      }
      // The names of the languages an operator can write in.
      if (table == 'lib/legal.js NAMES') continue;
      expect(value.keys, containsAll(_languages), reason: table);
      final en = value['en'] as Map<String, dynamic>;
      for (final lang in _languages) {
        final here = value[lang] as Map<String, dynamic>;
        expect(
          here.keys.toSet().difference(en.keys.toSet()),
          isEmpty,
          reason: '$table $lang',
        );
        expect(
          en.keys.toSet().difference(here.keys.toSet()),
          isEmpty,
          reason: '$table $lang',
        );
      }
    }
  });

  test('no text is empty, and all fill in the same', () {
    final en = {
      for (final (where, lang, text, code) in texts())
        if (lang == 'en') where: (text, code),
    };
    for (final (where, lang, text, code) in texts()) {
      final (enText, enCode) = en[where]!;
      if (text != null && enText != null && enText.isNotEmpty) {
        expect(text.trim(), isNotEmpty, reason: '$lang $where');
      }
      if (enCode == null) continue;
      if (code == null) {
        // "${n} account" and the like need no function, a value does.
        expect(_filled(enCode), isEmpty, reason: '$lang $where');
        continue;
      }
      expect(_filled(code), _filled(enCode), reason: '$lang $where: $code');
    }
  });

  test('the address is the same throughout: tú, vous, tu', () {
    final wrong = {
      'es': RegExp(
        r'\b(usted(es)?|vosotr[oa]s|vuestr[oa]s?|sois|podáis|tengáis)\b',
        caseSensitive: false,
      ),
      'fr': RegExp(
        r"(?<![\wà-ÿ])((tu|toi|(?<!demi-)ton|ta|tes)(?![\wà-ÿ])|t')",
        caseSensitive: false,
      ),
      'it': RegExp(r'\b(Lei|Suo|Sua|Suoi|Sue)\b'),
    };
    for (final (where, lang, text, code) in texts()) {
      final pattern = wrong[lang];
      if (pattern == null) continue;
      expect(text ?? code!, isNot(matches(pattern)), reason: '$lang $where');
    }
  });

  test('French keeps its spaces before signs on the same line', () {
    for (final (where, lang, text, code) in texts()) {
      if (lang != 'fr') continue;
      expect(
        text ?? code!,
        isNot(matches(RegExp(text == null ? '« | »' : ' [:;!?»]|« '))),
        reason: where,
      );
    }
  });

  test('a page answers in the language of the browser, otherwise English', () async {
    for (final (accept, lang, title) in [
      ('es-MX,es;q=0.9', 'es', 'Invitación a Songvelope'),
      ('fr-CA', 'fr', 'Invitation à Songvelope'),
      ('it', 'it', 'Invito a Songvelope'),
      ('ja,it;q=0.5', 'it', 'Invito a Songvelope'),
      ('de-AT', 'de', 'Einladung zu Songvelope'),
      ('pt-BR', 'en', 'Invitation to Songvelope'),
      ('', 'en', 'Invitation to Songvelope'),
    ]) {
      final r = await http.get(
        pb.baseUrl.resolve('/invite/unknown'),
        headers: {'accept-language': accept},
      );
      expect(r.body, contains('<html lang="$lang">'), reason: accept);
      expect(r.body, contains(title), reason: accept);
    }
  });
}
