/// <reference path="../pb_data/types.d.ts" />

// Several deleted accounts per organization and band (ADR-0052, issue #1525).
//
// Deleting an account keeps its memberships as tombstones without a person
// (`user = ''`). The unique indexes on (user, organization) and (user, band)
// let only one such tombstone exist per organization and band, so deleting a
// second account there failed. They now cover memberships with a person
// only; a person is still in an organization and in a band at most once.
const INDEXES = {
  org_memberships: {
    name: "idx_org_memberships_user_org",
    columns: "org_memberships (user, organization)",
  },
  memberships: {
    name: "idx_memberships_user_band",
    columns: "memberships (user, band)",
  },
};

function setIndex(app, collectionName, where) {
  const { name, columns } = INDEXES[collectionName];
  const collection = app.findCollectionByNameOrId(collectionName);
  if (!collection.indexes.some((sql) => sql.includes(name))) {
    throw new Error(`${collectionName}: index ${name} not found`);
  }
  collection.indexes = collection.indexes.map((sql) =>
    sql.includes(name) ? `CREATE UNIQUE INDEX ${name} ON ${columns}${where}` : sql,
  );
  app.save(collection);
}

migrate(
  (app) => {
    for (const name of Object.keys(INDEXES)) setIndex(app, name, " WHERE user != ''");
  },
  (app) => {
    // Only possible while no organization or band holds two tombstones.
    for (const name of Object.keys(INDEXES)) setIndex(app, name, "");
  },
);
