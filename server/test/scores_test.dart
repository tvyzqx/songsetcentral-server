// MusicXML scores as attachments (KONZEPT E1): the three formats come back
// byte for byte, 10 MB are accepted, and allowing XML and ZIP does not let
// anything else in (above all SVGs that were refused before).
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/fixtures.dart';

const _mb = 1024 * 1024;

/// A ZIP with stored (uncompressed) entries, enough for the server's check;
/// [claimed] overrides the unpacked size in the directory.
List<int> _zip(Map<String, String> files, {int? claimed}) {
  final out = BytesBuilder();
  final dir = BytesBuilder();
  void u16(BytesBuilder b, int v) => b.add([v & 255, (v >> 8) & 255]);
  void u32(BytesBuilder b, int v) {
    u16(b, v & 0xffff);
    u16(b, (v >> 16) & 0xffff);
  }

  files.forEach((name, content) {
    final data = utf8.encode(content);
    final at = out.length;
    final n = utf8.encode(name);
    u32(out, 0x04034b50);
    for (final v in [20, 0, 0, 0, 0]) {
      u16(out, v);
    }
    u32(out, 0);
    u32(out, data.length);
    u32(out, data.length);
    u16(out, n.length);
    u16(out, 0);
    out.add(n);
    out.add(data);
    u32(dir, 0x02014b50);
    for (final v in [20, 20, 0, 0, 0, 0]) {
      u16(dir, v);
    }
    u32(dir, 0);
    u32(dir, data.length);
    u32(dir, claimed ?? data.length);
    u16(dir, n.length);
    for (final v in [0, 0, 0, 0]) {
      u16(dir, v);
    }
    u32(dir, 0);
    u32(dir, at);
    dir.add(n);
  });
  final start = out.length;
  final d = dir.toBytes();
  out.add(d);
  u32(out, 0x06054b50);
  u16(out, 0);
  u16(out, 0);
  u16(out, files.length);
  u16(out, files.length);
  u32(out, d.length);
  u32(out, start);
  u16(out, 0);
  return out.toBytes();
}

const _score = '<score-partwise version="4.0"><part-list/></score-partwise>';

void main() {
  late PocketBase pb;
  late BandFixture f;
  late String song;

  setUpAll(() async {
    pb = await PocketBase.start();
    f = await BandFixture.create(pb);
    song = (await f.createSong(f.admin))['id'] as String;
  });
  tearDownAll(() => pb.stop());

  Future<Response> upload(
    List<int> bytes,
    String filename, {
    Map<String, String> fields = const {},
  }) => f.admin.postMultipart(
    'attachments',
    {
      'id': uuid(),
      'organization': f.orgId,
      'song': song,
      'name': filename,
      ...fields,
    },
    fileField: 'file',
    bytes: bytes,
    filename: filename,
    contentType: 'application/octet-stream',
  );

  Future<List<int>> download(User user, Map<String, dynamic> record) async {
    final token = await user.send('POST', '/api/files/token');
    final r = await user.send(
      'GET',
      '/api/files/attachments/${record['id']}/${record['file']}'
          '?token=${token.json['token']}',
    );
    r.expectStatus(200);
    return r.raw.bodyBytes;
  }

  final xml = File('test/data/choral.musicxml').readAsBytesSync();
  final mxl = File('test/data/choral.mxl').readAsBytesSync();

  for (final (name, bytes) in [
    ('choral.musicxml', xml),
    ('choral.xml', xml),
    ('choral.mxl', mxl),
  ]) {
    test('$name comes back byte for byte for another member', () async {
      final r = await upload(bytes, name);
      r.expectStatus(200);
      expect(r.json['kind'], 'score');
      expect(r.json['size_bytes'], bytes.length);
      expect(r.json['file'], endsWith(name.substring(name.lastIndexOf('.'))));
      expect(await download(f.member, r.json), bytes);
    });
  }

  test('other ways to write MusicXML are accepted', () async {
    List<int> utf16(String s, {required bool little}) => [
      ...little ? [0xFF, 0xFE] : [0xFE, 0xFF],
      for (final c in s.codeUnits)
        ...little ? [c & 255, c >> 8] : [c >> 8, c & 255],
    ];
    const decl = '<?xml version="1.0" encoding="UTF-8"?>\n';
    final cases = {
      'declaration': utf8.encode('$decl$_score'),
      'bom': [
        0xEF, 0xBB, 0xBF, //
        ...utf8.encode('$decl$_score'),
      ],
      'comment': utf8.encode('$decl<!-- a > b -->\n<?x y?>$_score'),
      'timewise': utf8.encode('$decl<score-timewise/>'),
      'utf16le': utf16(
        '<?xml version="1.0" encoding="UTF-16"?>$_score',
        little: true,
      ),
    };
    for (final MapEntry(:key, :value) in cases.entries) {
      final r = await upload(value, '$key.musicxml');
      expect(r.status, 200, reason: '$key: $r');
      expect(await download(f.member, r.json), value, reason: key);
    }
  });

  test('a score of just under 10 MB is accepted, one over is not', () async {
    List<int> big(int size) {
      final start = utf8.encode('<?xml version="1.0"?><score-partwise><!--');
      final end = utf8.encode('--></score-partwise>');
      return [
        ...start,
        ...List<int>.filled(size - start.length - end.length, 0x78),
        ...end,
      ];
    }

    final ok = await upload(big(10 * _mb), 'big.musicxml');
    ok.expectStatus(200);
    expect(ok.json['size_bytes'], 10 * _mb);
    final tooBig = await upload(big(10 * _mb + 1), 'bigger.musicxml');
    expect(tooBig.status, 400);
    expect(tooBig.field('data.file.code'), 'validation_file_size_limit');
  });

  test('XML, SVG and ZIP files that are no score are refused', () async {
    final before = (await pb.superuser.list(
      'attachments',
      filter: 'song = "$song"',
    )).length;
    const decl = '<?xml version="1.0"?>';
    final cases = <String, List<int>>{
      'other.xml': utf8.encode('$decl<html><script>alert(1)</script></html>'),
      'fake.musicxml': utf8.encode('$decl<svgx xmlns="score-partwise"/>'),
      'comment.xml': utf8.encode('$decl<!-- <score-partwise> --><a/>'),
      'doctype.xml': utf8.encode('$decl<!DOCTYPE score-partwise><a/>'),
      'broken.xml': utf8.encode('$decl<!-- '),
      'nons.svg': utf8.encode('<svg width="1"><script>1</script></svg>'),
      'upper.svg': utf8.encode('$decl<SVG><script>1</script></SVG>'),
      'text.txt': utf8.encode('just text <score-partwise/>'),
      'utf16.txt': [0xFF, 0xFE, 0x61, 0, 0x62, 0],
      'plain.zip': _zip({'a.txt': 'x'}),
      'noscore.mxl': _zip({'META-INF/container.xml': '<container/>'}),
      'nocontainer.mxl': _zip({'score.xml': _score}),
      'bomb.mxl': _zip({
        'META-INF/container.xml': '<container/>',
        'score.xml': _score,
      }, claimed: 200 * _mb),
      'cut.mxl': mxl.sublist(0, 400),
    };
    for (final MapEntry(:key, :value) in cases.entries) {
      final r = await upload(value, key);
      expect(r.status, 400, reason: '$key: $r');
    }
    final after = await pb.superuser.list(
      'attachments',
      filter: 'song = "$song"',
    );
    expect(after.length, before);
  });

  test('kind follows the content, checksum and kind are fixed', () async {
    final sum = 'a' * 64;
    final r = await upload(
      utf8.encode('%PDF-1.4\n%%EOF\n'),
      'a.pdf',
      fields: {'kind': 'score', 'sha256': sum},
    );
    r.expectStatus(200);
    expect(r.json['kind'], 'other');
    expect(r.json['sha256'], sum);
    final changed = await f.admin.patch('attachments', r.json['id'] as String, {
      'kind': 'score',
      'sha256': 'b' * 64,
      'name': 'New name',
    });
    changed.expectStatus(200);
    expect(changed.json['kind'], 'other');
    expect(changed.json['sha256'], sum);
    expect(changed.json['name'], 'New name');
    final bad = await upload(xml, 'c.musicxml', fields: {'sha256': 'nope'});
    expect(bad.status, 400);
  });
}
