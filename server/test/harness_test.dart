import 'dart:async';
import 'dart:io';

import 'package:setding_server/pocketbase_harness.dart';
import 'package:test/test.dart';

/// The test harness itself (`lib/pocketbase_harness.dart`).
void main() {
  // The harness chooses a free port and only then starts PocketBase on it;
  // a test running in parallel could take the port in between and failed
  // the start with "address already in use" (issue #1319).
  group('a port taken while starting (#1319)', () {
    final original = PocketBase.portPicker;
    ServerSocket? taken;

    setUp(() async {
      taken = await ServerSocket.bind(InternetAddress.loopbackIPv4, 0);
    });

    tearDown(() async {
      PocketBase.portPicker = original;
      await taken?.close();
    });

    test('starts again on another port', () async {
      final picked = <int>[];
      PocketBase.portPicker = () async {
        final port = picked.isEmpty ? taken!.port : await original();
        picked.add(port);
        return port;
      };
      final pb = await PocketBase.start();
      try {
        expect(picked, hasLength(2));
        expect(picked.first, taken!.port);
        expect(pb.baseUrl.port, picked.last);
        expect((await pb.guest.send('GET', '/api/health')).status, 200);
      } finally {
        await pb.stop();
      }
    });

    test('gives up after ${PocketBase.portAttempts} taken ports', () async {
      var picks = 0;
      PocketBase.portPicker = () async {
        picks++;
        return taken!.port;
      };
      await expectLater(
        PocketBase.start(),
        throwsA(
          isA<StateError>().having(
            (e) => e.message,
            'message',
            contains('address already in use'),
          ),
        ),
      );
      expect(picks, PocketBase.portAttempts);
    });

    test('another start error fails at once', () async {
      var picks = 0;
      PocketBase.portPicker = () async {
        picks++;
        return original();
      };
      // Without an invitation key the server refuses to start (ADR-0063).
      await expectLater(
        PocketBase.start(environment: {'SETDING_INVITE_KEY': ''}),
        throwsA(isA<StateError>()),
      );
      expect(picks, 1);
    });
  });

  // Other test files write into the shared `server/pb_hooks` while this one
  // runs (compat_test.dart stamps `setding-version.txt`). A `migrate down`
  // that watched the hooks directory restarted and cancelled itself
  // (issue #1240).
  test(
    'a downgrade is not cancelled by a change in pb_hooks (#1240)',
    () async {
      final probe = File('../server/pb_hooks/harness-probe-$pid.txt');
      var pb = await PocketBase.start();
      var n = 0;
      final writer = Timer.periodic(
        const Duration(milliseconds: 100),
        (_) => probe.writeAsStringSync('${n++}\n'),
      );
      try {
        pb = await pb.downgrade('1795800000_invite_token.js');
      } finally {
        writer.cancel();
        if (probe.existsSync()) probe.deleteSync();
        await pb.stop();
      }
    },
  );
}
