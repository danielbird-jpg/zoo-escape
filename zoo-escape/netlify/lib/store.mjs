import { getStore } from "@netlify/blobs";
import { MINUTES, PTS, norm } from "./gen.mjs";

export const store = () => getStore({ name: "zoo", consistency: "strong" });
export const key = (code) => "z/" + norm(code);
export const json = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
export async function body(req) { try { return await req.json(); } catch { return {}; } }
export const LEVELS = PTS.length;

export function isOver(rec, now = Date.now()) {
  return rec.lv.every((l) => l.done) || now - rec.start > MINUTES * 60000 + 15000;
}
export const points = (rec) => rec.lv.reduce((a, l) => a + l.got, 0);

// What a student's own browser may see: their progress, plus the hints and answers they've earned.
export function view(rec, L) {
  return {
    code: rec.code, lang: rec.lang, period: rec.period, start: rec.start,
    now: Date.now(), over: isOver(rec), points: points(rec),
    lv: rec.lv.map((l, i) => ({
      done: l.done, wrong: l.wrong, hints: l.hints, got: l.got, at: l.at,
      hintText: L[i].hints.slice(0, l.hints), shown: l.done ? L[i].shown : null,
    })),
  };
}
export function summary(rec) {
  return {
    code: rec.code, lang: rec.lang, period: rec.period || "", points: points(rec),
    mask: rec.lv.reduce((a, l, i) => a | (l.done ? 1 << i : 0), 0),
    last: Math.max(0, ...rec.lv.map((l) => l.at)), over: isOver(rec),
  };
}
export async function allRecords() {
  const s = store();
  const { blobs } = await s.list({ prefix: "z/" });
  return (await Promise.all(blobs.map((b) => s.get(b.key, { type: "json" })))).filter(Boolean);
}
