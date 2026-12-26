import 'package:songsetcentral_server/pocketbase_harness.dart';

/// What a device keeps of one collection: the records by id and the revision
/// it has seen. It syncs like the app: everything after that revision, page
/// by page.
class DeviceTable {
  DeviceTable(this.collection, this.scope);

  final String collection;

  /// The app's filter for the organization.
  final String scope;
  final records = <String, Map<String, dynamic>>{};
  int cursor = 0;

  /// Receives one page; returns whether there may be more.
  Future<bool> page(Client client, {int size = 7}) async {
    final query = {
      'perPage': '$size',
      'sort': 'revision',
      'filter': '$scope && revision > $cursor',
    };
    final r = await client.send(
      'GET',
      Uri(
        path: '/api/collections/$collection/records',
        queryParameters: query,
      ).toString(),
    );
    r.expectStatus(200);
    final items = (r.json['items'] as List).cast<Map<String, dynamic>>();
    for (final item in items) {
      records[item['id'] as String] = item;
      cursor = item['revision'] as int;
    }
    return items.length == size;
  }

  Future<void> pull(Client client) async {
    while (await page(client)) {}
  }
}
