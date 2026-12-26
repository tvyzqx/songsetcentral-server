import 'dart:io';
import 'dart:typed_data';

/// A tiny S3 storage in memory: enough for the backup copies (put, get, head,
/// list, delete; path style). It only checks that requests are signed with
/// the right access key; the signature itself is checked against a real S3
/// server in a container (docs/SERVERLAUF.md).
class FakeS3 {
  FakeS3._(this._server);

  final HttpServer _server;
  final files = <String, Uint8List>{};

  /// When true, every request is refused, as with a wrong secret.
  bool refuse = false;

  static const accessKey = 'TESTKEY';

  String get url => 'http://127.0.0.1:${_server.port}';

  static Future<FakeS3> start() async {
    final s3 = FakeS3._(await HttpServer.bind(InternetAddress.loopbackIPv4, 0));
    s3._server.listen(s3._serve);
    return s3;
  }

  Future<void> stop() => _server.close(force: true);

  Future<void> _serve(HttpRequest q) async {
    final body = BytesBuilder();
    await q.forEach(body.add);
    final r = q.response;
    final signed = (q.headers.value('authorization') ?? '').contains(
      'Credential=$accessKey/',
    );
    if (refuse || !signed) {
      r.statusCode = 403;
      r.write('<Error><Code>AccessDenied</Code></Error>');
      return r.close();
    }
    // /bucket/key
    final path = q.uri.pathSegments;
    final key = path.skip(1).join('/');
    switch (q.method) {
      case 'PUT':
        files[key] = _unchunk(q, body.takeBytes());
        r.headers.set('ETag', '"x"');
      case 'GET' when key.isEmpty:
        final prefix = q.uri.queryParameters['prefix'] ?? '';
        r.headers.contentType = ContentType('application', 'xml');
        r.write('<?xml version="1.0"?><ListBucketResult>');
        r.write('<IsTruncated>false</IsTruncated>');
        for (final e in files.entries) {
          if (!e.key.startsWith(prefix)) continue;
          r.write(
            '<Contents><Key>${e.key}</Key><Size>${e.value.length}</Size>'
            '<LastModified>2026-12-26T00:00:00.000Z</LastModified>'
            '<ETag>"x"</ETag></Contents>',
          );
        }
        r.write('</ListBucketResult>');
      case 'GET' || 'HEAD':
        final data = files[key];
        if (data == null) {
          r.statusCode = 404;
          r.write('<Error><Code>NoSuchKey</Code></Error>');
        } else {
          r.headers.set('ETag', '"x"');
          r.headers.set('Last-Modified', 'Sat, 26 Dec 2026 00:00:00 GMT');
          r.headers.contentLength = data.length;
          if (q.method == 'GET') r.add(data);
        }
      case 'DELETE':
        files.remove(key);
        r.statusCode = 204;
      default:
        r.statusCode = 501;
    }
    await r.close();
  }

  static Uint8List _unchunk(HttpRequest q, Uint8List body) {
    if (!(q.headers.value('content-encoding') ?? '').contains('aws-chunked')) {
      return body;
    }
    throw StateError('chunked uploads are not supported here');
  }
}
