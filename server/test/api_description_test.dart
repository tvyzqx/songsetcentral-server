// The description of the interface in docs/schnittstelle: openapi.json for
// tools and README.md for people. Made from a running server (collections,
// fields, rules) and from the routes in pb_hooks, so it cannot say anything
// else than the server does. `make api-docs` writes it; this test compares it and
// asks the server whether every route refuses whom the description says.
import 'dart:convert';
import 'dart:io';

import 'package:songsetcentral_server/pocketbase_harness.dart';
import 'package:test/test.dart';

import 'rules_golden_test.dart' show formatRule;

final _update = Platform.environment['SSC_UPDATE_GOLDEN'] == '1';
final _docs = '${Directory.current.parent.path}/docs/schnittstelle';

/// Who may call a route: everybody, a signed-in person, or the operator.
enum Who { all, user, operator }

/// Every route of the hooks: who, what it does, the fields of the body.
/// A new route without an entry fails the test.
const routes = <String, (Who, String, List<String>)>{
  'GET /api/ssc/config': (
    Who.all,
    'Facts about the server the app needs before signing in: version, registration, links.',
    [],
  ),
  'POST /api/ssc/setup': (
    Who.all,
    'Sets up an empty server, once, with the one-time code from its log.',
    [
      'code',
      'organization',
      'group',
      'kind',
      'first_name',
      'last_name',
      'email',
      'password',
      'address',
      'private_libraries',
      'guest_sets',
      'operator_notice',
    ],
  ),
  'GET /api/ssc/legal': (
    Who.all,
    'Legal notice, privacy policy and terms of use of whoever runs the server: address, version and, where written on the server, the texts.',
    [],
  ),
  'GET /api/ssc/legal/terms': (
    Who.user,
    'The version of the terms of use and whether the person agreed to it.',
    [],
  ),
  'POST /api/ssc/legal/terms': (
    Who.user,
    'Agrees to the version of the terms the person has read; 409 when it has changed.',
    ['version'],
  ),
  'POST /api/ssc/content-reports': (
    Who.user,
    'Reports a song, a recording or a post the person sees to whoever runs the server.',
    ['collection', 'record', 'reason', 'comment'],
  ),
  'GET /api/ssc/operator/reports': (
    Who.operator,
    'What was reported, the open ones first.',
    [],
  ),
  'GET /api/ssc/operator/terms': (
    Who.operator,
    'Who agreed to the terms, when and how, and the wording of every version agreed to (`search`).',
    [],
  ),
  'GET /api/ssc/private-library': (
    Who.user,
    'Whether the person may have a private library, and theirs: organization, group, space, and until when it can still be read.',
    [],
  ),
  'POST /api/ssc/private-library': (
    Who.user,
    'Starts the person\'s private library, or answers with the one that is there.',
    [],
  ),
  'DELETE /api/ssc/private-library': (
    Who.user,
    'Deletes the person\'s private library from the server for good.',
    [],
  ),
  'GET /api/ssc/guest-sets/{id}': (
    Who.user,
    'Whether the group `id` may show sets to guests, and what it shows right now; for those who plan its sets.',
    [],
  ),
  'POST /api/ssc/guest-sets': (
    Who.user,
    'Shows a set to guests without an account for `hours` 1–24 (6). `songs` are the entries of the set with their texts: `{item, title, artist, sections: [{kind, label, lines: [[[chord, text]]]}]}`. A former release of the group ends. The address is in the answer once.',
    ['band', 'set', 'hours', 'chords', 'songs'],
  ),
  'PATCH /api/ssc/guest-sets/{id}': (
    Who.user,
    'Other songs, chords or hours from now; only for whoever released the set.',
    ['hours', 'chords', 'songs'],
  ),
  'DELETE /api/ssc/guest-sets/{id}': (
    Who.user,
    'Ends the release at once; for those who plan the sets of the group.',
    [],
  ),
  'GET /api/ssc/guest-set': (
    Who.all,
    'For guests: the texts of a released set and where its leader is, with the secret of the address in the header `X-SSC-Guest`. Without the texts when `v` is the present `version`.',
    [],
  ),
  'POST /api/ssc/invites': (
    Who.user,
    'Creates an invitation link (organization admins; group leaders for their group). `days` 1–90 (7), `max_uses` 1–1000 (no limit).',
    ['organization', 'band', 'contact', 'days', 'max_uses'],
  ),
  'GET /api/ssc/invites/{id}/link': (
    Who.user,
    'Shows an active link again to those who manage it.',
    [],
  ),
  'GET /api/ssc/invites/{token}': (
    Who.all,
    'Whom an invitation leads to, and its state: valid, expired, revoked, used.',
    [],
  ),
  'POST /api/ssc/invites/{token}/redeem': (
    Who.user,
    'Joins with an invitation.',
    [],
  ),
  'GET /api/ssc/lineup': (
    Who.user,
    'People who can be put into the lineup of a set.',
    [],
  ),
  'GET /api/ssc/lineup/{set}/emails': (
    Who.user,
    'Mail addresses of the lineup, for those who plan the set.',
    [],
  ),
  'POST /api/ssc/organizations/{id}/people/{user}/name': (
    Who.user,
    'An admin corrects the name of a member.',
    ['first_name', 'last_name', 'nickname'],
  ),
  'GET /api/ssc/organizations/{id}/storage': (
    Who.user,
    'Used storage and limit, for those who upload.',
    [],
  ),
  'GET /api/ssc/organizations/{id}/storage/groups': (
    Who.user,
    'Used storage by group, for admins.',
    [],
  ),
  'GET /api/ssc/organizations/{id}/personal-storage': (
    Who.user,
    'Storage of the person’s own PDFs.',
    [],
  ),
  'POST /api/ssc/organization-requests': (
    Who.all,
    'Asks the operator for a new organization, if the server takes requests.',
    [],
  ),
  'GET /api/ssc/organization-requests/mine': (
    Who.user,
    'The person’s own request.',
    [],
  ),
  'DELETE /api/ssc/organization-requests/mine': (Who.user, 'Withdraws it.', []),
  'POST /api/ssc/organization-requests/sweep': (
    Who.operator,
    'Removes old requests now.',
    [],
  ),
  'GET /api/ssc/calendar-link': (
    Who.user,
    'Whether the person has an address for calendar apps, and since when.',
    [],
  ),
  'POST /api/ssc/calendar-link': (
    Who.user,
    'Creates the address for calendar apps; an earlier one stops working. It is in the answer once.',
    ['lang'],
  ),
  'DELETE /api/ssc/calendar-link': (Who.user, 'Ends the address.', []),
  'GET /calendar/{file}': (
    Who.all,
    'The person’s dates as an iCalendar file; whoever knows the address can read it.',
    [],
  ),
  'GET /api/ssc/account/data': (
    Who.user,
    'Everything the server knows about the person, with the addresses of their own files.',
    [],
  ),
  'POST /api/ssc/account/sign-out-everywhere': (
    Who.user,
    'Ends every session of the person, this one too.',
    [],
  ),
  'POST /api/ssc/read-keys': (
    Who.user,
    'Creates a read-only key for a group’s website (leaders, after an admin set `organizations.read_keys`). The key is in the answer once.',
    ['band', 'name', 'scopes', 'days'],
  ),
  'POST /api/ssc/read-keys/{id}/revoke': (Who.user, 'Ends a key for good.', []),
  'GET /api/ssc/read/{what}': (
    Who.all,
    '`events`, `setlists` or `songs` of a group as JSON, with a key in the header `X-SSC-Key`. At most 60 requests a minute per key.',
    [],
  ),
  'GET /api/ssc/operator/status': (
    Who.operator,
    'Version, disk space, backups, mail, errors, missing legal texts and the number of open reports; no names or contents.',
    [],
  ),
  'GET /api/ssc/operator/organizations': (
    Who.operator,
    'All organizations with their admins, numbers and space, open links for new ones, and the rules. No private libraries.',
    [],
  ),
  'GET /api/ssc/operator/organizations/{id}': (
    Who.operator,
    'One organization with its groups and people and their roles; no titles or contents.',
    [],
  ),
  'GET /api/ssc/operator/accounts': (
    Who.operator,
    'Accounts with their organizations and roles, 50 a page (`search`, `page`).',
    [],
  ),
  'POST /api/ssc/operator/{action}': (
    Who.operator,
    '`backup`, `trial-restore`, `diagnose`, `test-mail`, `mail-settings` (`host`, `port`, `username`, `password`, `from`; saved once a test mail went out; `enabled` false takes the mailbox away), `email-confirmation` (`mode` auto or off), `private-libraries` (`mode` off, on or organizations; `limit_mb` per person; `delete_now` with `confirm`: "delete" removes those no longer allowed), `guest-sets` or `copies` (`mode` as well), `legal` (`kind` imprint, privacy or terms, with the texts `de` and `en`; empty ones take them away), `report` (`id`, `decision` block, restore, delete or close, `note`), `organization-create` (`name`, `email` of an account that becomes its admin; without it the answer is a link), `organization-save` (`id`, and what changes: `name`, `limit_mb`, `copies`, `private_libraries`, `guest_sets`), `organization-role` (`id`, `user` or `email`, `role` admin, librarian, member or remove), `organization-close`, `organization-restore`, `organization-purge` (`confirm`: its name), `organization-invitation` (`id`, `revoke`) or `password-link` (`id`).',
    [
      'lang',
      'mode',
      'limit_mb',
      'delete_now',
      'confirm',
      'host',
      'port',
      'username',
      'password',
      'from',
      'enabled',
      'id',
      'name',
      'email',
      'user',
      'role',
      'copies',
      'private_libraries',
      'guest_sets',
      'revoke',
      'kind',
      'de',
      'en',
      'decision',
      'note',
    ],
  ),
  'POST /api/ssc/diagnose/echo': (
    Who.all,
    'Only for the running check itself; 404 for everybody else.',
    [],
  ),
  'POST /api/ssc/trash/purge': (
    Who.operator,
    'Empties the trash now, or one deleted group or closed organization.',
    ['collection', 'id'],
  ),
  'GET /invite/{token}': (Who.all, 'Page of an invitation link.', []),
  'GET /reset-password/{token}': (
    Who.all,
    'Page to choose a new password.',
    [],
  ),
  'POST /reset-password/{token}': (Who.all, 'Saves it.', []),
  'GET /confirm-email/{token}': (
    Who.all,
    'Page to confirm a mail address.',
    [],
  ),
  'POST /confirm-email/{token}': (Who.all, 'Confirms it.', []),
  'GET /organization-request/{token}': (
    Who.all,
    'Page on which the operator decides about a request.',
    [],
  ),
  'POST /organization-request/{token}': (Who.all, 'The decision.', []),
  'GET /account': (
    Who.all,
    'Page for one’s own account and the administration of groups.',
    [],
  ),
  'GET /operator': (Who.all, 'Page for the operator.', []),
  'GET /setlist': (
    Who.all,
    'Page for guests who sing along; the secret is after `#`.',
    [],
  ),
  'GET /legal/{kind}': (
    Who.all,
    'Page with the legal notice, privacy policy or terms of use of the operator (`imprint`, `privacy`, `terms`).',
    [],
  ),
  'GET /pages/{file}': (Who.all, 'Files of these pages.', []),
  'GET /setup': (Who.all, 'Page to set up an empty server.', []),
  'GET /setup/{file}': (Who.all, 'Files of this page.', []),
  'GET /.well-known/assetlinks.json': (
    Who.all,
    'Links open the Android app.',
    [],
  ),
  'GET /.well-known/apple-app-site-association': (
    Who.all,
    'Links open the iOS app.',
    [],
  ),
};

/// The routes in the hooks, as `METHOD /path`.
Set<String> _routesInHooks() => {
  for (final f in Directory('pb_hooks').listSync().whereType<File>())
    if (f.path.endsWith('.pb.js'))
      for (final m in RegExp(
        r'routerAdd\(\s*"([A-Z]+)",\s*"([^"]+)"',
      ).allMatches(f.readAsStringSync()))
        '${m[1]} ${m[2]}',
};

Map<String, Object> _schema(Map<String, dynamic> f, Map<String, String> names) {
  final many = (f['maxSelect'] as num? ?? 1) > 1;
  final one = switch (f['type']) {
    'number' => {'type': f['onlyInt'] == true ? 'integer' : 'number'},
    'bool' => {'type': 'boolean'},
    'json' => <String, Object>{},
    'date' || 'autodate' => {'type': 'string', 'format': 'date-time'},
    'email' => {'type': 'string', 'format': 'email'},
    'file' => {
      'type': 'string',
      'description': 'File name; upload as multipart/form-data.',
    },
    'relation' => {
      'type': 'string',
      'description': 'Id in ${names[f['collectionId']] ?? f['collectionId']}.',
    },
    'select' => {'type': 'string', 'enum': f['values'] as Object},
    _ => {
      'type': 'string',
      if ((f['max'] as num? ?? 0) > 0) 'maxLength': f['max'] as Object,
      if ('${f['pattern'] ?? ''}'.isNotEmpty) 'pattern': f['pattern'] as Object,
    },
  };
  return many
      ? {'type': 'array', 'items': one, 'maxItems': f['maxSelect'] as Object}
      : {...one};
}

Map<String, Object> _openApi(List<Map<String, dynamic>> collections) {
  final names = {
    for (final c in collections) c['id'] as String: c['name'] as String,
  };
  final paths = <String, Map<String, Object>>{};
  final schemas = <String, Object>{};
  Map<String, Object> answer(String text) => {'description': text};
  List<Object> parameters(String path) => [
    for (final m in RegExp(r'\{(\w+)\}').allMatches(path))
      {
        'name': m[1]!,
        'in': 'path',
        'required': true,
        'schema': {'type': 'string'},
      },
  ];
  const user = [
    {'user': <String>[]},
  ];
  for (final e in routes.entries) {
    final [method, path] = e.key.split(' ');
    final (who, text, fields) = e.value;
    paths.putIfAbsent(path, () => {})[method.toLowerCase()] = {
      'summary': text,
      'tags': ['SongSetCentral'],
      if (who == Who.user) 'security': user,
      if (who == Who.operator)
        'security': [
          {'operator': <String>[]},
        ],
      if (path.contains('{')) 'parameters': parameters(path),
      if (fields.isNotEmpty)
        'requestBody': {
          'content': {
            'application/json': {
              'schema': {
                'type': 'object',
                'properties': {for (final f in fields) f: <String, Object>{}},
              },
            },
          },
        },
      'responses': {
        '200': answer('OK'),
        if (who != Who.all) '401': answer('Not signed in.'),
        'default': answer(
          'An error: {status, message, data: {field: {code, message}}}.',
        ),
      },
    };
  }
  for (final c in collections) {
    final name = c['name'] as String;
    final fields = (c['fields'] as List).cast<Map<String, dynamic>>().where(
      (f) => f['hidden'] != true,
    );
    schemas[name] = {
      'type': 'object',
      'required': [
        for (final f in fields)
          if (f['required'] == true) f['name'] as String,
      ],
      'properties': {
        for (final f in fields) f['name'] as String: _schema(f, names),
      },
    };
    final body = {
      'content': {
        'application/json': {
          'schema': {r'$ref': '#/components/schemas/$name'},
        },
      },
    };
    void add(String method, String path, String rule, String text) {
      final value = c[rule] as String?;
      if (value == null) return; // Nobody but the operator.
      paths.putIfAbsent(path, () => {})[method] = {
        'summary': text,
        'tags': [name],
        if (value.isNotEmpty && name != 'users') 'security': user,
        'description': 'Rule:\n\n${formatRule(value)}',
        if (path.contains('{')) 'parameters': parameters(path),
        if (method == 'post' || method == 'patch') 'requestBody': body,
        'responses': {
          (method == 'delete' ? '204' : '200'): answer('OK'),
          'default': answer('Not found, not allowed or not valid.'),
        },
      };
    }

    final records = '/api/collections/$name/records';
    add(
      'get',
      records,
      'listRule',
      'Lists the $name one may see (page, perPage, sort, filter).',
    );
    add('post', records, 'createRule', 'Creates one of $name.');
    add('get', '$records/{id}', 'viewRule', 'One of $name.');
    add('patch', '$records/{id}', 'updateRule', 'Changes one of $name.');
    add('delete', '$records/{id}', 'deleteRule', 'Deletes one of $name.');
  }
  return {
    'openapi': '3.1.0',
    'info': {
      'title': 'SongSetCentral server',
      // The server's own version is in /api/ssc/config.
      'version': '1',
      'license': {'name': 'MIT', 'identifier': 'MIT'},
      'description': 'Generated from the server; see README.md.',
    },
    'paths': {for (final k in paths.keys.toList()..sort()) k: paths[k]!},
    'components': {
      'securitySchemes': {
        for (final (key, text) in [
          ('user', 'Token of POST /api/collections/users/auth-with-password.'),
          (
            'operator',
            'Token of POST /api/collections/_superusers/auth-with-password.',
          ),
        ])
          key: {
            'type': 'apiKey',
            'in': 'header',
            'name': 'Authorization',
            'description': text,
          },
      },
      'schemas': schemas,
    },
  };
}

String _readme(List<Map<String, dynamic>> collections) {
  final out = StringBuffer('''
# Schnittstelle der Zentrale / The server's interface

Erzeugt mit `make api-docs` aus dem laufenden Server, nicht von Hand ändern. Der Test `api_description_test.dart` vergleicht
beides. Für Werkzeuge: [`openapi.json`](openapi.json). Alle Regeln im Wortlaut: [`rules.txt`](../../server/test/golden/rules.txt).

Generated from the running server with `make api-docs`; do not edit. A test compares both.

- Anmelden / sign in: `POST /api/collections/users/auth-with-password` mit `identity`, `password`; das `token` kommt danach in die Kopfzeile `Authorization`.
- Abgleich / sync: `GET /api/collections/<name>/records?sort=revision&filter=revision>N` liefert alles, was nach Stand N geändert wurde. Gelöschtes bleibt mit `deleted` sichtbar.
- Ändern / change: `revision` mitschicken, auf der die Änderung beruht. `409` nennt die Felder, die inzwischen jemand anderes geändert hat.
- Fehler / errors: `{status, message, data: {feld: {code, message}}}`.

## Eigene Adressen / Own routes

| | Adresse | Wer | Was |
|---|---|---|---|
''');
  const who = {
    Who.all: 'alle / everybody',
    Who.user: 'angemeldet / signed in',
    Who.operator: 'Betreiber / operator',
  };
  for (final e in routes.entries) {
    final [method, path] = e.key.split(' ');
    out.writeln('| $method | `$path` | ${who[e.value.$1]} | ${e.value.$2} |');
  }
  out.write('''

## Sammlungen / Collections

„–“: nur der Betreiber. Wer genau, entscheiden die Regeln und die Prüfungen in `server/pb_hooks`.
"–": the operator only. The rules and the checks in `server/pb_hooks` decide who exactly.

| Sammlung | Lesen | Anlegen | Ändern | Löschen | Felder |
|---|---|---|---|---|---|
''');
  String may(Map<String, dynamic> c, String rule) =>
      c[rule] == null ? '–' : 'ja';
  for (final c in collections) {
    final fields = [
      for (final f in (c['fields'] as List).cast<Map<String, dynamic>>())
        if (f['hidden'] != true) '${f['name']}',
    ];
    out.writeln(
      '| `${c['name']}` | ${may(c, 'listRule')} | ${may(c, 'createRule')} | ${may(c, 'updateRule')} | '
      '${may(c, 'deleteRule')} | ${fields.join(', ')} |',
    );
  }
  return '$out';
}

void main() {
  late PocketBase pb;
  setUpAll(() async => pb = await PocketBase.start(fresh: true));
  tearDownAll(() => pb.stop());

  test('every route is described, and nothing that is gone', () {
    expect(_routesInHooks(), routes.keys.toSet());
  });

  test('the description fits the server (`make api-docs` updates it)', () async {
    final r = await pb.superuser.send('GET', '/api/collections?perPage=500');
    final collections = [
      for (final c in (r.json['items'] as List).cast<Map<String, dynamic>>())
        if (c['system'] != true) c,
    ]..sort((a, b) => '${a['name']}'.compareTo('${b['name']}'));
    final expected = {
      'openapi.json':
          '${const JsonEncoder.withIndent(' ').convert(_openApi(collections))}\n',
      'README.md': _readme(collections),
    };
    for (final e in expected.entries) {
      final file = File('$_docs/${e.key}');
      if (_update) {
        file
          ..createSync(recursive: true)
          ..writeAsStringSync(e.value);
      }
      expect(
        file.existsSync() ? file.readAsStringSync() : '',
        e.value,
        reason: 'run `make api-docs` and read the difference',
      );
    }
  });

  test('routes refuse whom the description says', () async {
    final user = await pb.signUp();
    for (final e in routes.entries) {
      final [method, pattern] = e.key.split(' ');
      final path = pattern.replaceAllMapped(RegExp(r'\{\w+\}'), (_) => 'x');
      Future<int> ask(Client c) async => (await c.send(
        method,
        path,
        body: method == 'GET' ? null : {},
      )).status;
      final guest = await ask(pb.guest);
      if (e.value.$1 == Who.all) {
        // Only the route for keys asks for one.
        if (pattern != '/api/ssc/read/{what}') {
          expect(guest, isNot(401), reason: e.key);
        }
      } else {
        expect(guest, 401, reason: e.key);
      }
      if (e.value.$1 == Who.operator) {
        expect(await ask(user), 403, reason: e.key);
      }
    }
  });
}
