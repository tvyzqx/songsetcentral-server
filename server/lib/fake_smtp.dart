import 'dart:async';
import 'dart:convert';
import 'dart:io';

/// A mail the server sent to [FakeSmtp].
class Mail {
  Mail(this.to, this.raw);

  final List<String> to;

  /// Headers and body as sent.
  final String raw;

  /// The decoded text of the mail: every part, quoted-printable and base64
  /// decoded, and the decoded subject.
  late final String text = _decode(raw);

  String get subject => _header('subject');

  String _header(String name) {
    final unfolded = raw
        .split('\r\n\r\n')
        .first
        .replaceAll(RegExp(r'\r\n[ \t]+'), ' ');
    for (final line in unfolded.split('\r\n')) {
      if (line.toLowerCase().startsWith('$name:')) {
        return _decodeWords(line.substring(name.length + 1).trim());
      }
    }
    return '';
  }

  /// The links in the mail's text.
  List<String> get links => RegExp(
    r'https?://[^\s<>"]+',
  ).allMatches(text).map((m) => m.group(0)!).toSet().toList();

  static String _decodeWords(String value) => value.replaceAllMapped(
    RegExp(r'=\?([^?]+)\?([bBqQ])\?([^?]*)\?=\s*'),
    (m) {
      final bytes = m.group(2)!.toLowerCase() == 'b'
          ? base64.decode(m.group(3)!)
          : _quotedPrintable(m.group(3)!.replaceAll('_', ' '));
      return utf8.decode(bytes, allowMalformed: true);
    },
  );

  static List<int> _quotedPrintable(String body) {
    final out = <int>[];
    final text = body.replaceAll(RegExp(r'=\r?\n'), '');
    for (var i = 0; i < text.length; i++) {
      final c = text.codeUnitAt(i);
      if (c == 0x3d && i + 2 < text.length) {
        final hex = int.tryParse(text.substring(i + 1, i + 3), radix: 16);
        if (hex != null) {
          out.add(hex);
          i += 2;
          continue;
        }
      }
      out.add(c);
    }
    return out;
  }

  static String _decode(String raw) {
    final out = StringBuffer();
    // Every part: its headers, an empty line, its body up to a boundary.
    final parts = raw.split(RegExp(r'\r\n--[^\r\n]+(\r\n|$)'));
    for (final part in parts) {
      final split = part.indexOf('\r\n\r\n');
      if (split < 0) continue;
      final headers = part.substring(0, split).toLowerCase();
      final body = part.substring(split + 4);
      if (headers.contains('quoted-printable')) {
        out.writeln(utf8.decode(_quotedPrintable(body), allowMalformed: true));
      } else if (headers.contains('base64')) {
        try {
          out.writeln(
            utf8.decode(
              base64.decode(body.replaceAll(RegExp(r'\s'), '')),
              allowMalformed: true,
            ),
          );
        } on FormatException {
          out.writeln(body);
        }
      } else {
        out.writeln(body);
      }
    }
    return out.toString().replaceAll('\r\n', '\n');
  }
}

/// A minimal SMTP server that keeps the mails it gets, so tests read what
/// the server under test sent (no TLS; takes every password).
class FakeSmtp {
  FakeSmtp._(this._server);

  final ServerSocket _server;
  final mails = <Mail>[];

  /// When true, every mail is refused, as a broken mail server would.
  bool refuse = false;

  /// User name and password of the latest sign-in, as PLAIN sends them.
  String signedInWith = '';

  int get port => _server.port;

  static Future<FakeSmtp> start() async {
    final smtp = FakeSmtp._(
      await ServerSocket.bind(InternetAddress.loopbackIPv4, 0),
    );
    smtp._server.listen(smtp._serve);
    return smtp;
  }

  Future<void> stop() => _server.close();

  /// The mails sent since the last call.
  List<Mail> take() {
    final taken = List.of(mails);
    mails.clear();
    return taken;
  }

  void _serve(Socket socket) {
    var to = <String>[];
    var data = StringBuffer();
    var inData = false;
    var pending = '';
    void reply(String line) => socket.write('$line\r\n');
    reply('220 fake.smtp ESMTP');
    socket
        .cast<List<int>>()
        .transform(latin1.decoder)
        .listen(
          (chunk) {
            pending += chunk;
            while (true) {
              final end = pending.indexOf('\r\n');
              if (end < 0) break;
              final line = pending.substring(0, end);
              pending = pending.substring(end + 2);
              if (inData) {
                if (line == '.') {
                  inData = false;
                  if (refuse) {
                    reply('554 refused');
                  } else {
                    mails.add(Mail(to, data.toString()));
                    reply('250 ok');
                  }
                  to = [];
                  data = StringBuffer();
                } else {
                  data.write(line.startsWith('..') ? line.substring(1) : line);
                  data.write('\r\n');
                }
                continue;
              }
              final command = line.toUpperCase();
              if (command.startsWith('EHLO') || command.startsWith('HELO')) {
                reply('250-fake.smtp');
                reply('250 AUTH PLAIN');
              } else if (command.startsWith('AUTH PLAIN ')) {
                signedInWith = utf8.decode(base64.decode(line.substring(11)));
                reply('235 ok');
              } else if (command.startsWith('MAIL FROM')) {
                reply(refuse ? '554 refused' : '250 ok');
              } else if (command.startsWith('RCPT TO')) {
                to.add(
                  line.substring(line.indexOf('<') + 1, line.indexOf('>')),
                );
                reply('250 ok');
              } else if (command == 'DATA') {
                inData = true;
                reply('354 go');
              } else if (command == 'RSET' || command == 'NOOP') {
                reply('250 ok');
              } else if (command == 'QUIT') {
                reply('221 bye');
                socket.close();
              } else {
                reply('502 not implemented');
              }
            }
          },
          onError: (_) {},
          cancelOnError: true,
        );
  }
}
