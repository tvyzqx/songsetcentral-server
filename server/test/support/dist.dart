import 'dart:io';

import 'package:test/test.dart';

/// The example file titled [title] on the self-hosting page [page]
/// (`website/src/content/docs/self-hosting/<page>.mdx`), the same on the German
/// and the English page (tool/server-dist/doc-example.py). The tests run what
/// the documentation shows (ADR-0063 §5).
String docExample(String page, String title) {
  final r = Process.runSync('python3', [
    '${Directory.current.parent.path}/tool/server-dist/doc-example.py',
    page,
    title,
  ]);
  if (r.exitCode != 0) throw StateError('${r.stderr}');
  return r.stdout as String;
}

/// A free port of the system; it may be taken again before it is used.
Future<int> freePort() async {
  final socket = await ServerSocket.bind(InternetAddress.loopbackIPv4, 0);
  final port = socket.port;
  await socket.close();
  return port;
}

/// Runs [start] (e.g. `docker compose up -d` with the port mapped) on a free
/// port and returns the port. The port is only free when it is chosen: when
/// [start] fails because something took it meanwhile, it runs again on a new
/// one (#1321); every other failure throws at once. [pick] chooses the port
/// (tests).
Future<int> startOnFreePort(
  Future<ProcessResult> Function(int port) start, {
  Future<int> Function() pick = freePort,
  int attempts = 5,
}) async {
  final taken = RegExp(
    r'port is already allocated|address already in use',
    caseSensitive: false,
  );
  for (var attempt = 1; ; attempt++) {
    final port = await pick();
    final r = await start(port);
    if (r.exitCode == 0) return port;
    final output = '${r.stdout}${r.stderr}';
    if (attempt < attempts && taken.hasMatch(output)) continue;
    throw StateError('the start on port $port failed:\n$output');
  }
}

/// The server bundle a test runs (ADR-0063): the release artifact named by
/// `SSC_TEST_BUNDLE`, or one built now with
/// tool/server-dist/build-bundle.sh, a stub web client and [version].
class TestBundle {
  TestBundle._(this.archive, this.version, this.index, {required this.built});

  /// The `.tar.gz`.
  final String archive;

  /// Its `VERSION`.
  final String version;

  /// Its web client's `index.html`.
  final String index;

  /// Built by the test (with `SHA256SUMS` next to it), not given.
  final bool built;

  /// The directory name inside the archive.
  String get name => 'songsetcentral-server-$version';

  static final _root = Directory.current.parent.path;

  static Future<TestBundle> obtain(Directory work, String version) async {
    var archive = Platform.environment['SSC_TEST_BUNDLE'] ?? '';
    final built = archive.isEmpty;
    if (built) {
      final web = Directory('${work.path}/web')..createSync(recursive: true);
      // Private like a fresh temporary directory: the bundle must still be
      // readable for every user.
      await Process.run('chmod', ['700', web.path]);
      File('${web.path}/index.html').writeAsStringSync(
        '<!doctype html><html><head><base href="/"></head>'
        '<body><!-- songsetcentral web client ($version) --></body></html>',
      );
      final build = await Process.run(
        '$_root/tool/server-dist/build-bundle.sh',
        [],
        environment: {
          'OUT': '${work.path}/dist',
          'WEB_DIR': web.path,
          'SERVER_VERSION': version,
        },
      );
      expect(build.exitCode, 0, reason: '${build.stdout}${build.stderr}');
      archive = (build.stdout as String).trim().split('\n').last;
    }
    Future<String> read(String path) async {
      final r = await Process.run('tar', [
        '-xzOf',
        archive,
        '--wildcards',
        '*/$path',
      ]);
      expect(r.exitCode, 0, reason: '$path in $archive: ${r.stderr}');
      return r.stdout as String;
    }

    return TestBundle._(
      archive,
      (await read('VERSION')).trim(),
      await read('pb_public/index.html'),
      built: built,
    );
  }
}
