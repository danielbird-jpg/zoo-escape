import type { Config } from "@netlify/functions";
import { makeLevels, MINUTES } from "../lib/gen.mjs";
import { store, key, json, body, allRecords, summary, isOver } from "../lib/store.mjs";
import { isAdmin } from "../lib/auth.mjs";

// Teacher-only actions: require the signed teacher session cookie from /api/admin-login.
export default async (req: Request) => {
  if (!(await isAdmin(req))) return json({ error: "Please sign in again." }, 401);
  const b = await body(req);
  const s = store();

  if (b.action === "list") {
    const recs = await allRecords();
    return json({
      minutes: MINUTES, now: Date.now(),
      rows: recs.map((r: any) => ({ ...summary(r), start: r.start, lv: r.lv })),
    });
  }
  if (b.action === "key") {
    const code = String(b.code || "");
    const one = (lang: string) => makeLevels(code, lang).map((l: any) => l.shown);
    return json({ java: one("java"), python: one("python") });
  }
  if (b.action === "delete") {
    await s.delete(key(b.code));
    return json({ ok: true });
  }
  if (b.action === "extend") {
    const r = await s.get(key(b.code), { type: "json" });
    if (!r) return json({ error: "Not found." }, 404);
    r.start += Math.max(1, Math.min(30, Number(b.minutes) || 5)) * 60000;
    await s.setJSON(key(b.code), r);
    return json({ ok: true, over: isOver(r) });
  }
  if (b.action === "clear") {
    const gone = (await allRecords()).filter((r: any) => !b.period || (r.period || "") === b.period);
    await Promise.all(gone.map((r: any) => s.delete(key(r.code))));
    return json({ ok: true, deleted: gone.length });
  }
  return json({ error: "Unknown action." }, 400);
};

export const config: Config = { path: "/api/admin", method: "POST" };
