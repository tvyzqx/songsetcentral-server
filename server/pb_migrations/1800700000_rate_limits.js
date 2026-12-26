/// <reference path="../pb_data/types.d.ts" />

// A rehearsal is one address: PocketBase counts requests per IP address, and
// everybody in the room's Wi-Fi has the same. With 50 people, each asking for
// what changed, the limits meant for strangers refused more than half of the
// answers to a date. Signed-in people therefore get their own, higher limits;
// those for guests stay. Limits the operator changed are left alone.
const PLENTY = [
  { label: "/api/", duration: 10, before: 300, after: 3000 },
  { label: "*:create", duration: 5, before: 20, after: 500 },
];
// Twenty people of a choir sign up in the same minute.
const SIGN_UP = { label: "users:create", duration: 60, before: 5, after: 20 };

migrate(
  (app) => {
    const settings = app.settings();
    const rules = [];
    for (const rule of settings.rateLimits.rules || []) {
      const r = {
        label: rule.label,
        audience: rule.audience,
        duration: rule.duration,
        maxRequests: rule.maxRequests,
      };
      const same = (x) =>
        r.label === x.label && !r.audience && r.duration === x.duration && r.maxRequests === x.before;
      const more = PLENTY.find(same);
      if (more) {
        rules.push({ ...r, audience: "@guest" }, { ...r, audience: "@auth", maxRequests: more.after });
      } else if (same(SIGN_UP)) {
        rules.push({ ...r, maxRequests: SIGN_UP.after });
      } else {
        rules.push(r);
      }
    }
    settings.rateLimits.rules = rules;
    app.save(settings);
  },
  (app) => {
    const settings = app.settings();
    const rules = [];
    for (const rule of settings.rateLimits.rules || []) {
      const r = {
        label: rule.label,
        audience: rule.audience,
        duration: rule.duration,
        maxRequests: rule.maxRequests,
      };
      const more = PLENTY.find((x) => x.label === r.label);
      if (more && r.audience === "@auth" && r.maxRequests === more.after) continue;
      if (more && r.audience === "@guest" && r.maxRequests === more.before) r.audience = "";
      if (r.label === SIGN_UP.label && r.maxRequests === SIGN_UP.after) r.maxRequests = SIGN_UP.before;
      rules.push(r);
    }
    settings.rateLimits.rules = rules;
    app.save(settings);
  },
);
