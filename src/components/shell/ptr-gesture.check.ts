import { judge, SLOP } from "./ptr-gesture";

let n = 0;
const is = (got: string, want: string, what: string) => {
  n++;
  if (got !== want) { console.error(`FAIL ${what}: got ${got}, want ${want}`); process.exit(1); }
};

// The bug this function exists to prevent: the opening frames of a real downward pull.
is(judge(1, 0), "wait", "1px of sideways noise, no vertical travel yet");
is(judge(2, 1), "wait", "thumb wobble");
is(judge(-3, 2), "wait", "wobble the other way");
is(judge(0, 0), "wait", "no movement at all");
is(judge(5, 5), "wait", "still inside the slop");

// A pull, including one that arrives crooked.
is(judge(0, 10), "pull", "straight down");
is(judge(3, 12), "pull", "down with a lean");
is(judge(-5, 20), "pull", "down with a lean the other way");
is(judge(0, SLOP), "pull", "exactly at the slop, straight down");

// Not a pull.
is(judge(20, 2), "drop", "sideways swipe");
is(judge(-20, 2), "drop", "sideways the other way");
is(judge(0, -20), "drop", "scrolling up");
is(judge(2, -20), "drop", "scrolling up with a lean");
is(judge(10, 10), "drop", "an exact diagonal belongs to the page");
is(judge(12, 10), "drop", "mostly sideways");
is(judge(7, -7), "drop", "up and across");

// A gesture that starts as noise and resolves downward must still be caught: the same
// finger, sampled later, has to read as a pull rather than stay stuck on its first frame.
const path: Array<[number, number]> = [[1, 0], [1, 1], [2, 3], [1, 7], [2, 14], [0, 30]];
const verdicts = path.map(([x, y]) => judge(x, y));
is(verdicts.join(","), "wait,wait,wait,pull,pull,pull", "a real thumb's opening path");

console.log(`ptr-gesture.check.ts ok (${n} assertions)`);
