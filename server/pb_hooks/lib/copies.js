/// <reference path="../../pb_data/types.d.ts" />

// Who decides whether members may copy songs of their groups into their own
// library (docs/VERWALTUNG.md). Three levels, the upper one wins:
//
// 1. the operator: `off` (nobody, not even leaders), `on` (everybody) or
//    `organizations` (they decide; what it was before there was a choice);
// 2. the organization: `copies` = yes, no, or empty for "the groups decide";
// 3. the group: `leave_copies`, where its leaders always may.
//
// PocketBase runs every hook handler in its own context, so handlers load
// this module with require().

const STATE = "copies";
const MODES = ["organizations", "off", "on"];

function mode(app) {
  const saved = require(`${__hooks}/lib/state.js`).get(app, STATE) || {};
  return MODES.includes(saved.mode) ? saved.mode : MODES[0];
}

/// Saves what the operator chose. Every organization gets a new revision, so
/// that the apps ask again.
function choose(app, value) {
  if (!MODES.includes(value)) {
    throw new BadRequestError("Not off, on or organizations.", {
      mode: new ValidationError("invalid_mode", "Not off, on or organizations."),
    });
  }
  if (value === mode(app)) return;
  require(`${__hooks}/lib/state.js`).set(app, STATE, { mode: value });
  for (const org of app.findRecordsByFilter("organizations", "deleted = false && personal = false", "", 0, 0)) {
    app.save(org);
  }
}

/// What counts in [org]: `no`, `yes` or `groups`.
function rule(app, org) {
  const now = mode(app);
  if (now !== "organizations") return now === "on" ? "yes" : "no";
  return org.getString("copies") || "groups";
}

/// Adds the rule to an organization the API sends, as `copies_rule`: the app
/// does not have to know the levels.
function enrich(e) {
  if (!e.record.collection().fields.getByName("copies") || e.record.getBool("personal")) return;
  e.record.withCustomData(true);
  e.record.set("copies_rule", rule(e.app, e.record));
}

module.exports = { MODES, mode, choose, rule, enrich };
