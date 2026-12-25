// Sets of the other bands of the organization, read-only (ADR-0081, #1677).

/// How far back sets of other bands are returned (ADR-0081: 12 months).
const WINDOW_MONTHS = 12;

/// The first day of the window as PocketBase stores dates: today, 00:00 UTC,
/// [WINDOW_MONTHS] months back.
function windowStart(now) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCMonth(d.getUTCMonth() - WINDOW_MONTHS);
  return d.toISOString().replace("T", " ");
}

/// The `played` values of a song item, only the known ones (ADR-0046).
function played(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result = {};
  if (typeof value.key === "string") result.key = value.key;
  if (typeof value.tempo === "number") result.tempo = value.tempo;
  if (typeof value.sequence === "string") result.sequence = value.sequence;
  return Object.keys(result).length > 0 ? result : null;
}

/// An item of a set with the allowlisted fields of ADR-0081 §2: song items
/// with song, transposition, sequence and `played`, without their note;
/// markers (every other type, ADR-0047) with type, icon and text (`note`),
/// without their notes (`details`, ADR-0087).
function item(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result = { id: typeof value.id === "string" ? value.id : "" };
  if (value.type === "song") {
    result.type = "song";
    if (typeof value.song === "string" && value.song) result.song = value.song;
    if (typeof value.transpose === "number") result.transpose = value.transpose;
    if (typeof value.sequence === "string") result.sequence = value.sequence;
    const p = played(value.played);
    if (p) result.played = p;
    return result;
  }
  result.type = typeof value.type === "string" ? value.type : "text";
  if (typeof value.icon === "string") result.icon = value.icon;
  if (typeof value.note === "string") result.note = value.note;
  return result;
}

function items(set) {
  let list = [];
  try {
    list = JSON.parse(set.getString("items") || "[]");
  } catch (_) {
    list = [];
  }
  if (!Array.isArray(list)) return [];
  const result = [];
  for (const value of list) {
    const i = item(value);
    if (i) result.push(i);
  }
  return result;
}

/// GET /api/setding/org-sets: for every organization in which the signed-in
/// user leads a band or plans its sets, and is no organization admin (who
/// sees every set already), the sets of the organization's other bands
/// (bands the user is not a member of) whose gig date lies no more than 12
/// months back or later. Each set with allowlisted fields only (no notes of
/// song items, no lineup, no `origin`), the bands' names and the band
/// arrangements of the songs in those sets. Everyone else gets empty lists.
/// The client replaces its stored result with the answer.
function orgSets(e) {
  const userId = e.auth.id;
  const memberships = e.app.findRecordsByFilter(
    "memberships",
    "user = {:user} && deleted = false && band.deleted = false" +
      " && band.organization.deleted = false",
    "",
    0,
    0,
    { user: userId },
  );
  const ownBands = {};
  const orgs = {};
  for (const m of memberships) {
    const band = e.app.findRecordById("bands", m.getString("band"));
    ownBands[band.id] = true;
    const role = m.getString("role");
    if (role === "admin" || role === "planner") orgs[band.getString("organization")] = true;
  }
  for (const orgId in orgs) {
    // The organization must still count the user as a member, and its
    // admins see every set through the records API already.
    const orgMemberships = e.app.findRecordsByFilter(
      "org_memberships",
      "organization = {:org} && user = {:user} && deleted = false",
      "",
      1,
      0,
      { org: orgId, user: userId },
    );
    if (orgMemberships.length === 0 || orgMemberships[0].getString("role") === "admin") {
      delete orgs[orgId];
    }
  }

  const from = windowStart(new Date());
  const sets = [];
  const bands = [];
  const arrangements = [];
  for (const orgId in orgs) {
    const others = e.app.findRecordsByFilter(
      "bands",
      "organization = {:org} && deleted = false",
      "name",
      0,
      0,
      { org: orgId },
    );
    for (const band of others) {
      if (ownBands[band.id]) continue;
      const found = e.app.findRecordsByFilter(
        "setlists",
        "band = {:band} && deleted = false && gig_date != ''",
        "-gig_date",
        0,
        0,
        { band: band.id },
      ).filter((set) =>
        // In the window when any of its dates is (ADR-0088, #1840).
        require(`${__hooks}/lib/set_dates.js`).allDates(set).some((d) => d >= from),
      );
      if (found.length === 0) continue;
      bands.push({ id: band.id, name: band.getString("name"), organization: orgId });
      const songs = {};
      for (const set of found) {
        const setItems = items(set);
        for (const i of setItems) if (i.song) songs[i.song] = true;
        sets.push({
          id: set.id,
          band: band.id,
          name: set.getString("name"),
          gig_date: set.getString("gig_date"),
          extra_dates: require(`${__hooks}/lib/set_dates.js`).extraDates(set),
          venue: set.getString("venue"),
          items: setItems,
        });
      }
      for (const a of e.app.findRecordsByFilter(
        "arrangements",
        "band = {:band} && deleted = false",
        "",
        0,
        0,
        { band: band.id },
      )) {
        if (!songs[a.getString("song")]) continue;
        arrangements.push({
          id: a.id,
          band: band.id,
          song: a.getString("song"),
          transpose: a.getInt("transpose"),
          sequence: a.getString("sequence"),
          tempo: a.getInt("tempo"),
        });
      }
    }
  }
  return e.json(200, { sets: sets, bands: bands, arrangements: arrangements });
}

module.exports = { orgSets, windowStart };
