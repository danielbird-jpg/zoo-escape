import type { Config } from "@netlify/functions";
import { allRecords, summary, json } from "../lib/store.mjs";

// Leaderboard: codenames, points and levels cleared only.
export default async (req: Request) => {
  const period = new URL(req.url).searchParams.get("period") || "";
  const rows = (await allRecords())
    .map(summary)
    .filter((r) => !period || r.period === period)
    .sort((a, b) => b.points - a.points || a.last - b.last);
  return json({ rows }, 200, { "netlify-cdn-cache-control": "public, s-maxage=4, stale-while-revalidate=10" });
};

export const config: Config = { path: "/api/board", method: "GET" };
