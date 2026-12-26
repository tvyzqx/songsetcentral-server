// Dates, rehearsals and polls of a group. PocketBase runs every hook handler
// in its own context, so handlers load this module with require().

/// The fields that are checked for conflicts one by one, by collection.
const CONTENT = {
  events: [
    "title", "type", "starts_at", "ends_at", "location", "meeting_point", "contact",
    "clothing", "equipment", "travel", "parking", "catering", "notes", "cast",
  ],
  rehearsals: ["title", "starts_at", "event", "agenda", "goals", "follow_up", "tasks", "plan"],
  polls: ["title", "options", "closed"],
  posts: ["title", "body", "pinned"],
};

const TARGETS = { event: "events", rehearsal: "rehearsals", poll: "polls", post: "posts" };

function refuse(field, code, message) {
  throw new BadRequestError(message, { [field]: new ValidationError(code, message) });
}

/// What [field] of a record points to must be of the same band, or a member
/// could hang something on the date of another group (and learn that it is
/// there).
function sameBand(app, record, field) {
  const id = record.getString(field);
  if (!id) return null;
  let target = null;
  try {
    target = app.findRecordById(TARGETS[field], id);
  } catch (_) {
    // Answered like a wrong band: nobody learns what exists.
  }
  if (!target || target.getString("band") !== record.getString("band")) {
    refuse(field, "wrong_band", "It does not belong to this band.");
  }
  return target;
}

/// A reply or an answer: to exactly one thing of the band that is still there.
function checkReply(e) {
  const record = e.record;
  const fields = { poll_answers: ["poll"], post_reads: ["post"] }[record.collection().name] || ["event", "rehearsal"];
  const set = fields.filter((f) => record.getString(f) !== "");
  if (set.length !== 1) refuse(fields[0], "one_target", "Reply to one date.");
  const target = sameBand(e.app, record, set[0]);
  if (!(e.auth && e.auth.collection().name === "users")) return;
  if (record.getBool("deleted")) return;
  if (target.getBool("deleted")) refuse(set[0], "deleted", "It was deleted.");
  if (set[0] === "poll" && target.getBool("closed")) {
    refuse("poll", "closed", "The poll is closed.");
  }
  if (set[0] === "poll") checkJson(record, "answers", (v) => v && typeof v === "object" && !Array.isArray(v));
}

function checkJson(record, field, valid) {
  let value = null;
  try {
    value = JSON.parse(record.getString(field) || "null");
  } catch (_) {
    // Refused below.
  }
  if (!valid(value)) refuse(field, "invalid", "The value is not valid.");
}

function checkPoll(record) {
  checkJson(record, "options", (v) => Array.isArray(v) && v.length > 0 && v.length <= 100);
}

/// Clears what a purged record no longer keeps.
function clear(record) {
  for (const field of CONTENT[record.collection().name]) {
    // Required fields keep a sign.
    if (field === "title") record.set(field, "–");
    else if (field === "options" || field === "tasks" || field === "cast") record.set(field, []);
    else if (field === "plan") record.set(field, null);
    else if (field === "closed") record.set(field, true);
    else if (field === "pinned") record.set(field, false);
    else if (!(field === "starts_at" && record.collection().name === "events")) record.set(field, "");
  }
}

/// Deletes the replies to a purged date, rehearsal or poll.
function deleteReplies(app, record) {
  const name = record.collection().name;
  const field = Object.keys(TARGETS).find((f) => TARGETS[f] === name);
  const replies = app.findRecordsByFilter(
    { polls: "poll_answers", posts: "post_reads" }[name] || "event_replies", `${field} = {:id}`, "", 0, 0, { id: record.id },
  );
  for (const reply of replies) app.delete(reply);
}

module.exports = { CONTENT, sameBand, checkReply, checkPoll, clear, deleteReplies };
