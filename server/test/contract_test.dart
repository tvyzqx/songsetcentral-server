// What docs/VERTRAG.md promises. If a test here fails, the promise is about to
// be broken: ask Thomas, do not change the test.
import 'dart:io';

import 'package:test/test.dart';

final _root = Directory.current.parent.path;

Iterable<File> _files(List<String> places) sync* {
  for (final place in places) {
    final path = '$_root/$place';
    if (FileSystemEntity.isFileSync(path)) yield File(path);
    final dir = Directory(path);
    if (!dir.existsSync()) continue;
    yield* dir.listSync(recursive: true).whereType<File>();
  }
}

/// The text of the file; '' for pictures and other binary files.
String _text(File f) {
  try {
    return f.readAsStringSync();
  } on FileSystemException {
    return '';
  }
}

void main() {
  test('every promise names what protects it, and that is there', () {
    final text = File('$_root/docs/VERTRAG.md').readAsStringSync();
    final promises = text.split(RegExp(r'^### ', multiLine: true)).skip(1);
    expect(promises.length, greaterThanOrEqualTo(13));
    var number = 0;
    for (final promise in promises) {
      final title = promise.split('\n').first;
      expect(title, startsWith('Z${++number} '), reason: 'none may go');
      expect(promise, contains('- Schutz: '), reason: title);
      for (final m in RegExp('- Ort: `([^`]+)`').allMatches(promise)) {
        expect(File('$_root/${m.group(1)}').existsSync(), isTrue);
      }
      for (final m in RegExp(
        '- Schutz: `([^`]+)` „([^“]+)“',
      ).allMatches(promise)) {
        final file = File('$_root/${m.group(1)}');
        expect(file.existsSync(), isTrue, reason: '$title: ${file.path}');
        // A long name is written as several strings.
        final source = file.readAsStringSync().replaceAll(
          RegExp(r"'\s*\n\s*'"),
          '',
        );
        expect(source, contains(m.group(2)!), reason: '$title: ${file.path}');
      }
    }
    expect(
      File('$_root/AGENTS.md').readAsStringSync(),
      contains('docs/VERTRAG.md'),
    );
  });

  test('Z1 the setup asks for the notes for operators', () {
    final page = _text(File('pb_hooks/setup/index.html'));
    final box = RegExp('<input[^>]*id="operator_notice"[^>]*>');
    expect(box.allMatches(page), hasLength(1));
    expect(box.firstMatch(page)!.group(0), isNot(contains('checked')));
    expect(
      _text(File('pb_hooks/setup/setup.js')),
      contains(r'if (!$("operator_notice").checked) return fail('),
    );
  });

  test('Z2 no operator is named in the software', () {
    // The addresses of the source are no operator.
    final named = RegExp(r't-velope\.cc|7-tm\.de|ssc-zentrale|Timm\b|Thomas\b');
    for (final f in _files(['server/pb_hooks', 'install', 'docs/anleitung'])) {
      expect(_text(f), isNot(matches(named)), reason: f.path);
    }
  });

  test('Z4 the templates are for own, public domain and freely licensed '
      'songs', () {
    final templates = _text(File('pb_hooks/pages/legal_templates.js'));
    for (final part in [
      'Nur Lieder, Texte, Noten, Arrangements und Dateien',
      'die du oder ihr selbst geschrieben habt',
      'die gemeinfrei sind',
      'deren Lizenz das Speichern und Teilen in der Gruppe ausdrücklich',
      'fremde geschützte Liedtexte, Akkordblätter und Noten ohne Erlaubnis',
      'Nur eingeladene Personen',
      'that you or your group wrote',
      'that are in the public domain',
      'whose licence expressly allows',
      'Invited people only',
    ]) {
      expect(templates, contains(part));
    }
    final page = _text(File('pb_hooks/pages/legal.js'));
    expect(page, contains('keine Rechtsberatung und von keiner Fachperson'));
    expect(page, contains('not legal advice and have not been reviewed'));
    final certain = RegExp(
      'rechtssicher|abmahnsicher|legally (safe|compliant)',
      caseSensitive: false,
    );
    for (final f in _files([
      'server/pb_hooks',
      'install',
      'docs/anleitung',
      'README.md',
    ])) {
      expect(_text(f), isNot(matches(certain)), reason: f.path);
    }
  });

  test('Z11 no songs come with the server', () {
    final song = RegExp(
      r'\.(cho|chordpro|chopro|crd|musicxml|mxl|midi?|mp3|m4a|ogg|pdf)$',
    );
    expect(
      _files([
        'server/pb_hooks',
        'server/pb_migrations',
        'install',
      ]).map((f) => f.path).where(song.hasMatch),
      isEmpty,
    );
  });

  test('Z14 the software is called Songvelope', () {
    // The folder of the data on Mac and Windows, and the former name in the
    // settings that an update replaces.
    final kept = RegExp(
      r'(Application Support/|LOCALAPPDATA%\\|LOCALAPPDATA ")SongSetCentral-Zentrale|'
      r'\["Acme", "SongSetCentral"\]|\["Support", "SongSetCentral"\]',
    );
    for (final f in _files([
      'server/pb_hooks', 'install', 'docs/anleitung', 'README.md', 'LICENSE', //
      'tool/server-dist',
    ])) {
      final named = '${f.path}\n${_text(f).replaceAll(kept, '')}';
      expect(
        named,
        isNot(matches(RegExp('SongSet(?![a-z])|SONGSET'))),
        reason: f.path,
      );
    }
  });

  test('Z14 installations from before the new name still update', () {
    // Their installer looks for this package, their compose file for this image.
    expect(
      _text(File('$_root/tool/server-dist/build-bundle.sh')),
      contains(r'name="songsetcentral-server-$version"'),
    );
    expect(
      _text(File('$_root/.github/workflows/image.yml')),
      allOf(
        contains('old=ghcr.io/tvyzqx/songsetcentral-server'),
        contains(r'$old:$version $old:latest'),
      ),
    );
    for (final f in ['Songvelope starten.command', 'zentrale.ps1']) {
      expect(
        _text(File('$_root/install/desktop/$f')),
        contains('SongSetCentral-Zentrale'),
        reason: '$f: the data is there',
      );
    }
  });
}
