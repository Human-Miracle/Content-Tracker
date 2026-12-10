// Run: npx tsx src/components/tracker/filters.check.ts
import assert from "node:assert/strict";
import type { NoteSummary } from "@/lib/api-types";
import type { StepKey } from "@/lib/platforms";
import { matchesFilter, countByFilter, groupByFolder } from "./filters";

const mk = (id: string, done: StepKey[], keys: StepKey[], folderId: string | null = null): NoteSummary => ({
  id, folderId, type: "script", title: id, preview: "", platforms: [], comments: 0, updatedAt: "", createdAt: "",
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

// --- pipeline stages ---
import { stageOf, groupByStage, nextStep, publishedShare } from "./stages";
const post = (id: string, done: StepKey[], keys: StepKey[]): NoteSummary => ({ ...mk(id, done, keys), type: "post" });
assert.equal(stageOf(mk("i", [], all)), "idea");
assert.equal(stageOf(a), "written");
assert.equal(stageOf(b), "shot");
assert.equal(stageOf(mk("ed", ["written", "shot", "edited"], all)), "edited");
assert.equal(stageOf(c), "published");
// A post only ever has written + posting steps, so it can only reach idea/written/published.
assert.equal(stageOf(post("p1", [], ["written", "posted_x"])), "idea");
assert.equal(stageOf(post("p2", ["written"], ["written", "posted_x"])), "written");
assert.equal(stageOf(post("p3", ["written", "posted_x"], ["written", "posted_x"])), "published");
assert.equal(nextStep(b)?.key, "edited");
assert.equal(nextStep(d), null);
assert.deepEqual(publishedShare([a, b, c, d]), { done: 2, total: 4 });
const cols = groupByStage([a, b, c, d]);
assert.deepEqual(Object.keys(cols), ["idea", "written", "shot", "edited", "published"]);
assert.deepEqual(cols.published.map((n) => n.id), ["c", "d"]); // complete notes sink
console.log("stages ok");
