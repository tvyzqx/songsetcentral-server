// Several dates for one set (ADR-0088, #1840): `gig_date` is the first date,
// `extra_dates` the further ones.

/// At most this many further dates per set.
const MAX_EXTRA_DATES = 20;

/// The further dates of [set] as stored, or [] when the field is empty or
/// not a list of strings.
function extraDates(set) {
  let value;
  try {
    value = JSON.parse(set.getString("extra_dates") || "[]");
  } catch (_) {
    return [];
  }
  if (!Array.isArray(value)) return [];
  return value.filter((d) => typeof d === "string" && d !== "");
}

/// Every date of [set], the first one first; [] for a set without a date.
function allDates(set) {
  const first = set.getString("gig_date");
  if (!first) return [];
  return [first, ...extraDates(set)];
}

/// A request that writes `extra_dates` sends a list of at most
/// [MAX_EXTRA_DATES] valid dates; a set without `gig_date` has none.
function validate(e) {
  const record = e.record;
  let value;
  try {
    const raw = record.getString("extra_dates");
    value = raw === "" || raw === "null" ? [] : JSON.parse(raw);
  } catch (_) {
    value = null;
  }
  const valid =
    Array.isArray(value) &&
    value.length <= MAX_EXTRA_DATES &&
    value.every((d) => typeof d === "string" && !isNaN(new Date(d.replace(" ", "T")).getTime()));
  if (!valid) {
    throw new BadRequestError("The further dates of a set must be a list of at most 20 dates.", {
      extra_dates: new ValidationError(
        "invalid_dates",
        "The further dates of a set must be a list of at most 20 dates.",
      ),
    });
  }
  // Stored as PocketBase writes dates, so they compare as strings.
  value = record.getString("gig_date")
    ? value.map((d) => new Date(d.replace(" ", "T")).toISOString().replace("T", " "))
    : [];
  record.set("extra_dates", value);
  e.next();
}

/// The fields of a set that are checked for conflicts one by one.
const CONTENT = [
  "name",
  "gig_date",
  "extra_dates",
  "venue",
  "items",
  "lineup",
  "lineup_custom",
  "lineup_contacts",
  "archived",
  "event",
  "template",
  "cast",
];

module.exports = { CONTENT, allDates, extraDates, validate, MAX_EXTRA_DATES };
