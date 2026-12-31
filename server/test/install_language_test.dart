// The scripts people install with speak German or English, by the language of
// the system; everything else is English.
@TestOn('linux')
library;

import 'dart:io';

import 'package:test/test.dart';

void main() {
  final install = '${Directory.current.parent.path}/install';
  final german = RegExp(
    r'[äöüßÄÖÜ]|\b(Zentrale|Sicherung|nicht|Bitte|bitte|läuft|Einmal|Adresse|'
    r'Beenden|Daten|braucht|fehlt|eigene[sr]?|FEHLER)\b',
  );

  Future<String> run(
    String program,
    List<String> args,
    Map<String, String> env,
  ) async {
    final r = await Process.run(
      program,
      args,
      environment: {'PATH': Platform.environment['PATH']!, ...env},
      includeParentEnvironment: false,
    );
    return '${r.stdout}${r.stderr}';
  }

  const languages = {
    'de_DE.UTF-8': true,
    'de': true,
    'en_US.UTF-8': false,
    'fr_FR.UTF-8': false,
    'C': false,
    '': false,
  };

  test('install.sh and the command', () async {
    for (final MapEntry(key: lang, value: isGerman) in languages.entries) {
      for (final (program, args) in [
        ('bash', ['$install/install.sh', '--help']),
        ('bash', ['$install/install.sh', '--bundle']),
        ('bash', ['$install/install.sh', '--nonsense']),
        ('sh', ['$install/songsetcentral', 'help']),
      ]) {
        final text = await run(program, args, {'LANG': lang});
        expect(text, isNotEmpty);
        expect(german.hasMatch(text), isGerman, reason: '$lang: $text');
      }
      // Asked for expressly, it does not matter what the system speaks.
      final text = await run(
        'bash',
        ['$install/install.sh', '--help'],
        {'LANG': lang, 'SSC_LANG': isGerman ? 'en' : 'de'},
      );
      expect(german.hasMatch(text), !isGerman, reason: lang);
    }
  });

  test('the start file of the Mac, under both names', () async {
    final dir = Directory.systemTemp.createTempSync('ssc-start');
    addTearDown(() => dir.deleteSync(recursive: true));
    for (final f in Directory('$install/desktop').listSync().cast<File>()) {
      if (f.path.endsWith('.command')) {
        f.copySync('${dir.path}/${f.uri.pathSegments.last}');
      }
    }
    File('${dir.path}/VERSION').writeAsStringSync('9.9.9\n');
    File(
      '${dir.path}/pocketbase',
    ).writeAsStringSync('#!/bin/sh\necho "PB \$1"\n');
    await Process.run('chmod', ['755', '${dir.path}/pocketbase']);
    for (final name in ['Songvelope starten', 'Start Songvelope']) {
      for (final (lang, isGerman) in [('de', true), ('en', false)]) {
        final text = await run(
          'bash',
          ['${dir.path}/$name.command'],
          {
            'SSC_LANG': lang,
            'SSC_HOME': '${dir.path}/home',
            // Nothing answers there.
            'SSC_PORT': '9',
          },
        );
        expect(text, contains('9.9.9'));
        expect(text, contains('PB serve'));
        expect(german.hasMatch(text), isGerman, reason: text);
      }
    }
  });

  test('every text of the Windows script has both languages', () {
    final script = File('$install/desktop/zentrale.ps1').readAsStringSync();
    final code = [
      for (final line in script.split('\n'))
        if (!line.trimLeft().startsWith(RegExp('[#﻿]'))) line,
    ].join('\n');
    // Taken out of T "German" "English", nothing German is left.
    final rest = code.replaceAllMapped(
      RegExp(r'\(T "(?:[^"]*)" "([^"]*)"\)'),
      (m) => m.group(1)!,
    );
    expect(RegExp(r'\(T "').allMatches(code).length, greaterThan(8));
    expect(rest, isNot(matches(RegExp('Write-Host "'))));
    expect(
      german
          // The folder of the data keeps the former name (Z14).
          .firstMatch(rest.replaceAll('SongSetCentral-Zentrale', ''))
          ?.group(0),
      isNull,
    );
  });
}
