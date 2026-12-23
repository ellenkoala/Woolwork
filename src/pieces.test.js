import { describe, it, expect } from "vitest";
import {
  makePiece, setTally, setMemo, markRow, unmarkRow, fullRepeats, rowsWorked,
  rowsDoneThisRepeat, withFullRepeats, blockTimes, stitchTotal, rowInstruction,
} from "./pieces.js";

const ROWS = 12;
const times = (n, fn, x) => Array.from({ length: n }).reduce((v) => fn(v), x);
const done = (p) => markRow(p, ROWS);

describe("marking rows", () => {
  it("starts at row 1, moves up, and wraps to row 1 after the top row", () => {
    let p = makePiece("1A", ROWS);
    expect(p.row).toBe(11);
    p = done(p);
    expect([p.row, p.tallies]).toEqual([10, { 11: 1 }]);
    p = times(11, done, p);
    expect(p.row).toBe(11);
    expect(fullRepeats(p, ROWS)).toBe(1);
    expect(rowsDoneThisRepeat(p, ROWS).size).toBe(0);
  });

  it("counts full repeats and the rows done in the current one", () => {
    const p = times(12 * 7 + 3, done, makePiece("1A", ROWS));
    expect(fullRepeats(p, ROWS)).toBe(7);
    expect(rowsWorked(p)).toBe(87);
    expect([...rowsDoneThisRepeat(p, ROWS)]).toEqual([9, 10, 11]);
  });

  it("takes marks back one at a time, across the wrap, and stops at none", () => {
    const start = makePiece("1A", ROWS);
    const p = times(13, done, start);
    const back = times(13, (x) => unmarkRow(x, ROWS), p);
    expect(back).toEqual(start);
    expect(unmarkRow(start, ROWS)).toBe(start);
  });

  it("sets finished repeats without losing a part-worked one", () => {
    const p = withFullRepeats(times(3, done, makePiece("2A", ROWS)), ROWS, 5);
    expect(fullRepeats(p, ROWS)).toBe(5);
    expect(rowsWorked(p)).toBe(63);
    expect(p.row).toBe(8);
    expect(rowsWorked(withFullRepeats(p, ROWS, 0))).toBe(3);
  });

  it("removes empty marks and memos", () => {
    const p = setMemo(setTally(makePiece("1B", ROWS), 3, 2), 3, " check ");
    expect([p.tallies, p.memos]).toEqual([{ 3: 2 }, { 3: "check" }]);
    const q = setMemo(setTally(p, 3, 0), 3, " ");
    expect([q.tallies, q.memos]).toEqual([{}, {}]);
  });
});

describe("repeating across", () => {
  const block = { cStart: 4, cEnd: 11, times: 16 };
  const abbr = (id) => id;
  // Written left to right as on the chart; "." is a blank square
  const row = (s) => s.split(" ").map((x) => ({ stitch: x === "." ? "empty" : x, yarn: null }));
  const text = (s, n, b = block) => rowInstruction(row(s), n, b, 16, abbr);

  it("works out the stitch count", () => {
    expect(stitchTotal(16, block, 16)).toBe(136);
    expect(stitchTotal(16, null, 1)).toBe(16);
  });

  it("lets a piece have its own number of repeats", () => {
    expect(blockTimes(block, { times: null })).toBe(16);
    expect(blockTimes(block, { times: 7 })).toBe(7);
    expect(blockTimes(null, { times: 7 })).toBe(1);
  });

  it("reads odd rows right to left with the edges outside the repeat", () => {
    expect(text(". . . . . yo k2tog . ssk yo . . . . . .", 1)).toEqual({
      direction: "right to left",
      text: "k4, [k2, yo, ssk, k1, k2tog, yo, k1] × 16, k4",
    });
  });

  it("handles a row whose two edges differ", () => {
    expect(text(". . k2tog yo ssk yo . yo k2tog yo s2kp yo . . . .", 5).text).toBe(
      "k4, [yo, s2kp, yo, k2tog, yo, k1, yo, ssk] × 16, yo, k2tog, k2",
    );
  });

  it("reads blank even rows as purl, left to right", () => {
    expect(text(Array(16).fill(".").join(" "), 2)).toEqual({
      direction: "left to right",
      text: "Purl all 136 stitches",
    });
  });

  it("works without a repeat", () => {
    expect(text("yo yo . .", 2, null).text).toBe("yo ×2, p2");
  });
});
