// Random changes by several people on several devices at the same time:
// dates, polls, replies, annotations, songs and the trash. Afterwards every
// device that only ever asked for "what is new" has exactly what a new device
// would get, and no confirmed change was overwritten by an older one.
//
// SSC_FUZZ_SEEDS=1,2,3 runs other seeds, SSC_FUZZ_STEPS more steps.
@Timeout(Duration(minutes: 5))
library;

import 'dart:async';
import 'dart:io';
import 'dart:math';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'support/device.dart';
import 'support/fixtures.dart';

const _own = {'event_replies', 'poll_answers', 'annotations'};

class _Device {
  _Device(this.user, BandFixture f)
    : tables = {
        for (final c in ['events', 'polls', 'event_replies', 'poll_answers'])
          c: DeviceTable(c, 'band.organization = "${f.orgId}"'),
        'songs': DeviceTable('songs', 'organization = "${f.orgId}"'),
        'annotations': DeviceTable(
          'annotations',
          'song.organization = "${f.orgId}"',
        ),
      };

  final User user;
  final Map<String, DeviceTable> tables;

  Future<void> pull() async {
    for (final t in tables.values) {
      await t.pull(user);
    }
  }
}

void main() {
  final env = Platform.environment;
  final seeds = (env['SSC_FUZZ_SEEDS'] ?? '1,2,3').split(',').map(int.parse);
  final steps = int.parse(env['SSC_FUZZ_STEPS'] ?? '60');
  late PocketBase pb;
  setUpAll(() async => pb = await PocketBase.start());
  tearDownAll(() => pb.stop());

  for (final seed in seeds) {
    test('seed $seed', () async {
      final random = Random(seed);
      final f = await BandFixture.create(pb);
      final planner = await f.addPlanner();
      final devices = [
        for (final u in [f.admin, f.admin, planner, f.member, f.member])
          _Device(u, f),
      ];
      for (var i = 0; i < 3; i++) {
        await f.createSong(f.admin, title: 'Lied $i');
      }
      await Future.wait(devices.map((d) => d.pull()));

      /// Every confirmed value of a field with the revision it got.
      final written = <String, (int, Object?)>{};
      final statuses = <int, int>{};
      void confirm(String collection, Map<String, dynamic> body, Response r) {
        statuses[r.status] = (statuses[r.status] ?? 0) + 1;
        if (r.status != 200) return;
        final revision = r.json['revision'] as int;
        for (final e in body.entries) {
          if (e.key == 'revision' || e.key == 'id') continue;
          final key = '$collection/${r.json['id']}/${e.key}';
          final known = written[key];
          if (known == null || known.$1 < revision) {
            written[key] = (revision, r.json[e.key]);
          }
        }
      }

      T pick<T>(List<T> list) => list[random.nextInt(list.length)];
      String text() => 'T${random.nextInt(1000)}';

      Future<void> step(_Device d) async {
        final t = d.tables;
        final planned = d.user != f.member;
        Future<void> create(String c, Map<String, dynamic> body) async =>
            confirm(c, body, await d.user.post(c, {'id': uuid(), ...body}));
        Future<void> change(
          String c,
          Map<String, dynamic> record,
          Map<String, dynamic> body,
        ) async {
          final sent = {...body, 'revision': record['revision']};
          confirm(c, body, await d.user.patch(c, record['id'] as String, sent));
        }

        List<Map<String, dynamic>> live(String c) => [
          for (final r in t[c]!.records.values)
            if (r['purged'] != true) r,
        ];
        final what = random.nextInt(12);
        if (what == 0) return d.pull();
        if (what <= 2 && planned) {
          return what == 1
              ? create('events', {
                  'band': f.id,
                  'title': text(),
                  'starts_at':
                      '2027-0${1 + random.nextInt(9)}-01 18:00:00.000Z',
                })
              : create('polls', {
                  'band': f.id,
                  'title': text(),
                  'options': [
                    {'id': 'a', 'text': text()},
                  ],
                });
        }
        if (what <= 6 && planned) {
          final c = pick(['events', 'polls', if (d.user == f.admin) 'songs']);
          final records = live(c);
          if (records.isEmpty) return;
          final r = pick(records);
          final deleted = r['deleted'] == true;
          final body = switch (random.nextInt(8)) {
            0 => {'deleted': !deleted},
            1 when deleted => {'deleted': true, 'purged': true},
            _ when deleted => {'deleted': false},
            2 || 3 when c == 'events' => {'location': text()},
            4 when c == 'events' => {'notes': text(), 'clothing': text()},
            5 when c == 'polls' => {'closed': r['closed'] != true},
            _ => {'title': text()},
          };
          return change(c, r, body);
        }
        // What belongs to the person: a reply, an answer, a note.
        final c = pick(_own.toList());
        final target = switch (c) {
          'event_replies' => 'events',
          'poll_answers' => 'polls',
          _ => 'songs',
        };
        final body = switch (c) {
          'event_replies' => {
            'status': pick(['yes', 'maybe', 'no']),
          },
          'poll_answers' => {
            'answers': {'a': random.nextBool()},
          },
          _ => {
            'data': {'text': text()},
          },
        };
        final mine = [
          for (final r in t[c]!.records.values)
            if (r['user'] == d.user.id) r,
        ];
        if (mine.isNotEmpty && random.nextBool()) {
          return change(c, pick(mine), body);
        }
        final targets = live(target);
        if (targets.isEmpty) return;
        final field = {'events': 'event', 'polls': 'poll', 'songs': 'song'};
        return create(c, {
          if (c != 'annotations') 'band': f.id,
          'user': d.user.id,
          field[target]!: pick(targets)['id'],
          ...body,
        });
      }

      // Everybody at the same time, each device one thing after the other.
      await Future.wait([
        for (final d in devices)
          () async {
            for (var i = 0; i < steps; i++) {
              await step(d);
            }
          }(),
      ]);
      // It was not all refused, and nothing broke.
      expect(statuses[200], greaterThan(steps));
      expect(
        statuses.keys.where((s) => s >= 500),
        isEmpty,
        reason: '$statuses',
      );

      for (final d in devices) {
        await d.pull();
        final fresh = _Device(d.user, f);
        await fresh.pull();
        for (final c in fresh.tables.keys) {
          final known = {...d.tables[c]!.records};
          // The replies to something deleted for good vanish without a sign;
          // the app removes them with it.
          for (final (field, parents) in [
            ('event', 'events'),
            ('poll', 'polls'),
          ]) {
            known.removeWhere(
              (_, r) =>
                  _own.contains(c) &&
                  d.tables[parents]!.records[r[field]]?['purged'] == true,
            );
          }
          final now = fresh.tables[c]!.records;
          expect(known.keys.toSet(), now.keys.toSet(), reason: c);
          for (final id in now.keys) {
            expect(known[id], now[id], reason: '$c $id');
          }
        }
      }

      for (final e in written.entries) {
        final [collection, id, field] = e.key.split('/');
        final r = await pb.superuser.view(collection, id);
        if (r.status == 404) {
          expect(_own, contains(collection));
          continue;
        }
        // Deleting for good clears the content.
        if (r.json['purged'] == true) continue;
        expect(r.json[field], e.value.$2, reason: e.key);
      }
    });
  }
}
