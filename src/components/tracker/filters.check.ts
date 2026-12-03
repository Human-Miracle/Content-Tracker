// Run: npx tsx src/components/tracker/filters.check.ts
import assert from "node:assert/strict";
import type { NoteSummary } from "@/lib/api-types";
import type { StepKey } from "@/lib/platforms";
import { matchesFilter, countByFilter, groupByFolder } from "./filters";

const mk = (id: string, done: StepKey[], keys: StepKey[], folderId: string | null = null): NoteSummary => ({
  id, folderId, type: "script", title: id, preview: "", platforms: [], updatedAt: "", createdAt: "",
  steps: keys.map((key) => ({ key, done: done.includes(key), doneAt: null })),
});
const all: StepKey[] = ["written", "shot", "edited", "posted_instagram", "posted_tiktok"];
const a = mk("a", ["written"], all);
const b = mk("b", ["written", "shot"], all);
const c = mk("c", ["written", "shot", "edited", "posted_instagram"], all);
const d = mk("d", all, all);
const e = mk("e", ["written"], ["written"]); // post, no platforms
assert.ok(matchesFilter(a, "ready") && !matchesFilter(b, "ready") && !matchesFilter(e, "ready"));
assert.ok(matchesFilter(b, "shot") && !matchesFilter(c, "shot"));
assert.ok(matchesFilter(c, "posted") && matchesFilter(c, "cross") && !matchesFilter(d, "cross") && matchesFilter(d, "posted"));
assert.ok(matchesFilter(d, "done") && !matchesFilter(c, "done") && matchesFilter(mk("f", ["written"], ["written"]), "done"));
assert.deepEqual(countByFilter([a, b, c, d, e]), { all: 5, ready: 1, shot: 1, posted: 2, cross: 1, done: 2 });
const g = groupByFolder([mk("x", [], all, "f2"), mk("y", [], all, null), mk("z", [], all, "f1")], ["f1", "f2"]);
assert.deepEqual(g.map((x) => x.folderId), ["f1", "f2", null]);
console.log("filters ok");
