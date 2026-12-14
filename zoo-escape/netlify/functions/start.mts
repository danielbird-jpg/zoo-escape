import type { Config } from "@netlify/functions";
import { makeLevels, publicLevel, norm, PTS } from "../lib/gen.mjs";
import { store, key, json, view, body } from "../lib/store.mjs";

// Join or resume a game: returns this student's levels (no answers or hints) and their progress.
export default async (req: Request) => {
  const b = await body(req);
  const code = String(b.code || "").trim().replace(/\s+/g, " ").slice(0, 24);
  if (norm(code).length < 2) return json({ error: "Pick a codename with at least 2 characters." }, 400);
  const s = store();
  let rec = await s.get(key(code), { type: "json" });
  if (rec) {
    if (rec.token !== b.token) return json({ error: "That codename is already playing. Add your last initial, or ask your teacher to free it up." }, 409);
  } else {
    rec = {
      code, lang: b.lang === "python" ? "python" : "java", period: String(b.period || "").slice(0, 12),
      start: Date.now(), token: crypto.randomUUID(),
      lv: PTS.map(() => ({ done: false, wrong: 0, hints: 0, got: 0, at: 0 })),
    };
    const { modified } = await s.setJSON(key(code), rec, { onlyIfNew: true });
    if (!modified) return json({ error: "That codename was just taken. Try another." }, 409);
  }
  const L = makeLevels(rec.code, rec.lang);
  return json({ token: rec.token, levels: L.map(publicLevel), state: view(rec, L) });
};

export const config: Config = { path: "/api/start", method: "POST" };
