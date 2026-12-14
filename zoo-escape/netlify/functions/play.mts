import type { Config } from "@netlify/functions";
import { makeLevels, avail } from "../lib/gen.mjs";
import { store, key, json, view, body, isOver, LEVELS } from "../lib/store.mjs";

// A student's moves: { action: "answer" | "hint" | "state", code, token, level, answer }
export default async (req: Request) => {
  const b = await body(req);
  const s = store();
  const rec = await s.get(key(b.code), { type: "json" });
  if (!rec || rec.token !== b.token) return json({ error: "Session not found. Ask your teacher to free your codename, then start again." }, 403);
  const L = makeLevels(rec.code, rec.lang);
  if (b.action === "state") return json({ state: view(rec, L) });

  const i = Number(b.level);
  if (!Number.isInteger(i) || i < 0 || i >= LEVELS) return json({ error: "Unknown level." }, 400);
  if (isOver(rec)) return json({ error: "The clock has run out.", state: view(rec, L) }, 409);
  if (i > 0 && !rec.lv[i - 1].done) return json({ error: "Finish the previous level first.", state: view(rec, L) }, 409);
  const l = rec.lv[i];
  if (l.done) return json({ state: view(rec, L) });

  let result: any = {};
  if (b.action === "hint") {
    if (l.hints < 3) l.hints++;
  } else if (b.action === "answer") {
    if (L[i].check(b.answer)) {
      l.got = avail(l, i); l.done = true; l.at = Date.now() - rec.start;
      result = { correct: true };
    } else {
      l.wrong++;
      result = { correct: false, nudge: L[i].nudge(b.answer) };
    }
  } else return json({ error: "Unknown action." }, 400);

  await s.setJSON(key(rec.code), rec);
  return json({ ...result, state: view(rec, L) });
};

export const config: Config = { path: "/api/play", method: "POST" };
