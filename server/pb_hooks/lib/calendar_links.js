/// <reference path="../../pb_data/types.d.ts" />

// The calendar of a person as an address that calendar apps subscribe to:
// `<server>/calendar/<token>.ics`. Calendar apps cannot sign in, so whoever
// has the address can read the dates; it can be replaced or switched off at
// any time. The server only keeps a hash and shows the address once.
// PocketBase runs every hook handler in its own context, so handlers load
// this module with require().

const TOKEN_LENGTH = 40;
/// How long past dates stay in the calendar.
const PAST_DAYS = 90;

const LABELS = {
  de: {
    rehearsal: "Probe", meeting_point: "Treffpunkt", contact: "Kontakt", clothing: "Kleidung",
    equipment: "Mitbringen", notes: "Notizen", agenda: "Ablauf", goals: "Ziele",
  },
  en: {
    rehearsal: "Rehearsal", meeting_point: "Meeting point", contact: "Contact", clothing: "Clothing",
    equipment: "Bring along", notes: "Notes", agenda: "Agenda", goals: "Goals",
  },
  es: {
    rehearsal: "Ensayo", meeting_point: "Punto de encuentro", contact: "Contacto", clothing: "Ropa",
    equipment: "Traer", notes: "Notas", agenda: "Orden del día", goals: "Objetivos",
  },
  fr: {
    rehearsal: "Répétition", meeting_point: "Point de rendez-vous", contact: "Contact", clothing: "Tenue",
    equipment: "À apporter", notes: "Notes", agenda: "Ordre du jour", goals: "Objectifs",
  },
  it: {
    rehearsal: "Prova", meeting_point: "Punto di ritrovo", contact: "Contatto", clothing: "Abbigliamento",
    equipment: "Da portare", notes: "Note", agenda: "Ordine del giorno", goals: "Obiettivi",
  },
};

function linkOf(app, userId) {
  try {
    return app.findFirstRecordByData("calendar_links", "user", userId);
  } catch (_) {
    return null;
  }
}

/// Whether the person has an address, and since when.
function state(e) {
  const link = linkOf(e.app, e.auth.id);
  return e.json(200, { active: !!link, created: link ? link.getString("updated") : "" });
}

/// Makes a new address; the former one stops working.
function create(e) {
  const token = $security.randomString(TOKEN_LENGTH);
  const lang = require(`${__hooks}/lib/lang.js`).of((e.requestInfo().body || {})["lang"]);
  e.app.runInTransaction((app) => {
    const link = linkOf(app, e.auth.id) || new Record(app.findCollectionByNameOrId("calendar_links"));
    link.set("user", e.auth.id);
    link.set("token_hash", $security.sha256(token));
    link.set("lang", lang);
    app.save(link);
  });
  const base = require(`${__hooks}/lib/invites.js`).baseUrl(e.app);
  return e.json(200, { url: `${base}/calendar/${token}.ics` });
}

function revoke(e) {
  const link = linkOf(e.app, e.auth.id);
  if (link) e.app.delete(link);
  return e.json(200, { active: false });
}

function feed(e) {
  const match = /^([A-Za-z0-9]{40})\.ics$/.exec(e.request.pathValue("file"));
  let link = null;
  try {
    if (match) {
      link = e.app.findFirstRecordByData("calendar_links", "token_hash", $security.sha256(match[1]));
    }
  } catch (_) {
    link = null;
  }
  // The same answer for a wrong and a former address.
  if (!link) throw new NotFoundError("The requested resource wasn't found.");
  const header = e.response.header();
  header.set("Cache-Control", "private, no-store");
  header.set("X-Robots-Tag", "noindex");
  header.set("Content-Disposition", 'inline; filename="songvelope.ics"');
  return e.blob(200, "text/calendar; charset=utf-8", calendar(e.app, link));
}

/// The dates and rehearsals of the groups the person is in right now.
function calendar(app, link) {
  const labels = LABELS[link.getString("lang")] || LABELS.en;
  const cutoff = new DateTime().addDate(0, 0, -PAST_DAYS).string();
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Songvelope//Calendar//EN",
    "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Songvelope",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
  ];
  const bands = app.findRecordsByFilter(
    "memberships",
    "user = {:user} && deleted = false && band.deleted = false && band.organization.deleted = false",
    "", 0, 0, { user: link.getString("user") },
  ).map((m) => app.findRecordById("bands", m.getString("band")));
  for (const band of bands) {
    for (const name of ["events", "rehearsals"]) {
      const records = app.findRecordsByFilter(
        name,
        "band = {:band} && deleted = false && starts_at != '' && starts_at > {:cutoff}",
        "starts_at", 1000, 0, { band: band.id, cutoff: cutoff },
      );
      for (const r of records) lines.push(...entry(r, name, band.getString("name"), labels));
    }
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

function entry(record, collection, band, labels) {
  const start = record.getDateTime("starts_at");
  const end = collection === "events" ? record.getDateTime("ends_at") : null;
  const hours = collection === "events" ? 1 : 2;
  const about = [];
  const fields = collection === "events"
    ? ["meeting_point", "contact", "clothing", "equipment", "notes"]
    : ["agenda", "goals"];
  for (const f of fields) {
    const v = record.getString(f).trim();
    if (v) about.push(`${labels[f]}: ${v}`);
  }
  const title = record.getString("title").trim();
  const out = [
    "BEGIN:VEVENT",
    `UID:${record.id}@songsetcentral`,
    `DTSTAMP:${time(record.getDateTime("updated").unix())}`,
    `DTSTART:${time(start.unix())}`,
    `DTEND:${time(end && !end.isZero() && end.after(start) ? end.unix() : start.unix() + hours * 3600)}`,
    `SEQUENCE:${record.getInt("revision")}`,
    `SUMMARY:${escape(`${band}: ${title || labels.rehearsal}`)}`,
  ];
  const where = collection === "events" ? record.getString("location").trim() : "";
  if (where) out.push(`LOCATION:${escape(where)}`);
  if (about.length > 0) out.push(`DESCRIPTION:${escape(about.join("\n"))}`);
  out.push("END:VEVENT");
  return out;
}

function time(unix) {
  return new Date(Number(unix) * 1000).toISOString().replace(/[-:]/g, "").replace(/\.\d+Z/, "Z");
}

function escape(value) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[\x00-\x1f\x7f]/g, "");
}

/// Lines are at most 75 bytes long; the next one starts with a space.
function fold(line) {
  let out = "";
  let left = 75;
  for (const c of line) {
    const code = c.codePointAt(0);
    const n = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (n > left) {
      out += "\r\n ";
      left = 74;
    }
    out += c;
    left -= n;
  }
  return out;
}

module.exports = { state, create, revoke, feed };
