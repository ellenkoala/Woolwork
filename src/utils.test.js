import { describe, it, expect } from "vitest";
import {
  createGrid,
  newId,
  today,
  contrastText,
  hexToRgba,
  formatFlexDate,
  parsePurchaseDate,
  makeSection,
  extractSelection,
  rotateCW,
  flipH,
  flipV,
  migrateSection,
  migrateProject,
  fiberDisplay,
  buildPurchaseDate,
  loadJSON,
  escapeHtml,
  resizeSection,
  fitEdges,
} from "./utils.js";

describe("createGrid", () => {
  it("creates the requested number of rows and columns of empty cells", () => {
    const grid = createGrid(2, 3);
    expect(grid).toHaveLength(2);
    grid.forEach((row) => {
      expect(row).toHaveLength(3);
      row.forEach((cell) => expect(cell).toEqual({ stitch: "empty", yarn: null }));
    });
  });

  it("gives every cell its own object, so editing one never affects another", () => {
    const grid = createGrid(2, 2);
    grid[0][0].stitch = "knit";
    expect(grid[0][1].stitch).toBe("empty");
    expect(grid[1][0].stitch).toBe("empty");
  });
});

describe("newId", () => {
  it("returns a non-empty string", () => {
    expect(typeof newId()).toBe("string");
    expect(newId().length).toBeGreaterThan(0);
  });

  it("doesn't repeat across many calls", () => {
    const ids = new Set(Array.from({ length: 1000 }, () => newId()));
    expect(ids.size).toBe(1000);
  });
});

describe("today", () => {
  it("returns today's date as YYYY-MM-DD", () => {
    expect(today()).toBe(new Date().toISOString().slice(0, 10));
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("contrastText", () => {
  it("picks dark text for light backgrounds", () => {
    expect(contrastText("#ffffff")).toBe("#222");
  });

  it("picks light text for dark backgrounds", () => {
    expect(contrastText("#000000")).toBe("#fff");
  });

  it("falls back to black when no color is given", () => {
    expect(contrastText(null)).toBe("#000");
    expect(contrastText(undefined)).toBe("#000");
    expect(contrastText("")).toBe("#000");
  });
});

describe("hexToRgba", () => {
  it("converts a hex color and alpha into an rgba() string", () => {
    expect(hexToRgba("#ff0000", 0.5)).toBe("rgba(255,0,0,0.5)");
    expect(hexToRgba("#000000", 1)).toBe("rgba(0,0,0,1)");
  });
});

describe("formatFlexDate", () => {
  it("returns an empty string for no date", () => {
    expect(formatFlexDate("")).toBe("");
    expect(formatFlexDate(null)).toBe("");
  });

  it("returns just the year when only a year is given", () => {
    expect(formatFlexDate("2024")).toBe("2024");
  });

  it("returns 'Month Year' when only year and month are given", () => {
    expect(formatFlexDate("2024-03")).toBe("March 2024");
  });

  it("returns 'D Month Year' when a full date is given", () => {
    expect(formatFlexDate("2024-03-05")).toBe("5 March 2024");
  });
});

describe("parsePurchaseDate", () => {
  it("returns empty parts for no date", () => {
    expect(parsePurchaseDate("")).toEqual({ y: "", m: "", day: "" });
    expect(parsePurchaseDate(null)).toEqual({ y: "", m: "", day: "" });
  });

  it("splits a full date into year, month, day", () => {
    expect(parsePurchaseDate("2024-03-05")).toEqual({ y: "2024", m: "03", day: "05" });
  });

  it("fills in missing parts with empty strings", () => {
    expect(parsePurchaseDate("2024")).toEqual({ y: "2024", m: "", day: "" });
  });
});

describe("makeSection", () => {
  it("uses sensible defaults", () => {
    const s = makeSection();
    expect(s.name).toBe("Section 1");
    expect(s.rows).toBe(20);
    expect(s.cols).toBe(30);
    expect(s.currentRow).toBe(19);
    expect(s.grid).toHaveLength(20);
    expect(s.grid[0]).toHaveLength(30);
  });

  it("respects custom name/rows/cols", () => {
    const s = makeSection("Sleeve", 5, 10);
    expect(s.name).toBe("Sleeve");
    expect(s.rows).toBe(5);
    expect(s.cols).toBe(10);
    expect(s.currentRow).toBe(4);
    expect(s.grid).toHaveLength(5);
    expect(s.grid[0]).toHaveLength(10);
  });

  it("gives each section its own id", () => {
    expect(makeSection().id).not.toBe(makeSection().id);
  });
});

function cellGrid(rows) {
  return rows.map((row) => row.map((v) => ({ stitch: v, yarn: null })));
}
function symbols(cells) {
  return cells.map((row) => row.map((c) => c.stitch));
}

describe("extractSelection", () => {
  const grid = cellGrid([
    ["A", "B", "C"],
    ["D", "E", "F"],
    ["G", "H", "I"],
  ]);

  it("extracts the rectangle between two corners", () => {
    const result = extractSelection(grid, { r1: 0, c1: 0, r2: 1, c2: 1 });
    expect(symbols(result.cells)).toEqual([
      ["A", "B"],
      ["D", "E"],
    ]);
  });

  it("normalizes the selection when corners are given in reverse order", () => {
    const result = extractSelection(grid, { r1: 1, c1: 1, r2: 0, c2: 0 });
    expect(result).toMatchObject({ r1: 0, r2: 1, c1: 0, c2: 1 });
    expect(symbols(result.cells)).toEqual([
      ["A", "B"],
      ["D", "E"],
    ]);
  });

  it("returns a deep copy — editing the result never touches the original grid", () => {
    const result = extractSelection(grid, { r1: 0, c1: 0, r2: 0, c2: 0 });
    result.cells[0][0].stitch = "changed";
    expect(grid[0][0].stitch).toBe("A");
  });
});

describe("rotateCW", () => {
  it("rotates a grid 90 degrees clockwise", () => {
    const cells = cellGrid([
      ["A", "B", "C"],
      ["D", "E", "F"],
    ]);
    expect(symbols(rotateCW(cells))).toEqual([
      ["D", "A"],
      ["E", "B"],
      ["F", "C"],
    ]);
  });
});

describe("flipH", () => {
  it("mirrors each row left-to-right", () => {
    const cells = cellGrid([
      ["A", "B", "C"],
      ["D", "E", "F"],
    ]);
    expect(symbols(flipH(cells))).toEqual([
      ["C", "B", "A"],
      ["F", "E", "D"],
    ]);
  });
});

describe("flipV", () => {
  it("mirrors the rows top-to-bottom", () => {
    const cells = cellGrid([
      ["A", "B", "C"],
      ["D", "E", "F"],
    ]);
    expect(symbols(flipV(cells))).toEqual([
      ["D", "E", "F"],
      ["A", "B", "C"],
    ]);
  });
});

describe("migrateSection", () => {
  it("fills in fields introduced after older saves were created", () => {
    const old = { id: "s1", name: "Old Section", rows: 10, cols: 10 };
    const migrated = migrateSection(old);
    expect(migrated.id).toBe("s1");
    expect(migrated.rowNotes).toEqual({});
    expect(migrated.mistakeMarkers).toEqual({});
    expect(migrated.stitchMarkers).toEqual([]);
    expect(migrated.completedRows).toEqual([]);
  });

  it("never overwrites data that's already present", () => {
    const s = { id: "s1", rowNotes: { 0: "cast on here" }, completedRows: [0, 1] };
    const migrated = migrateSection(s);
    expect(migrated.rowNotes).toEqual({ 0: "cast on here" });
    expect(migrated.completedRows).toEqual([0, 1]);
  });
});

describe("migrateProject", () => {
  it("fills in defaults for a bare-bones old project", () => {
    const migrated = migrateProject({ id: "p1", name: "Old Project" });
    expect(migrated.yarnPalette).toEqual([]);
    expect(migrated.photos).toEqual([]);
    expect(migrated.log).toEqual([]);
    expect(migrated.notes).toBe("");
    expect(migrated.sections).toEqual([]);
  });

  it("migrates every section inside the project too", () => {
    const migrated = migrateProject({
      id: "p1",
      sections: [{ id: "s1" }, { id: "s2" }],
    });
    expect(migrated.sections).toHaveLength(2);
    migrated.sections.forEach((s) => expect(s.rowNotes).toEqual({}));
  });

  it("never overwrites data that's already present", () => {
    const migrated = migrateProject({ id: "p1", notes: "keep me", sections: [] });
    expect(migrated.notes).toBe("keep me");
  });
});

describe("fiberDisplay", () => {
  it("joins a multi-fibre blend, showing each percentage", () => {
    const p = { fibers: [{ type: "Merino", pct: 70 }, { type: "Silk", pct: 30 }] };
    expect(fiberDisplay(p)).toBe("70% Merino / 30% Silk");
  });

  it("omits the percentage for a fibre that makes up the whole thing", () => {
    expect(fiberDisplay({ fibers: [{ type: "Merino", pct: 100 }] })).toBe("Merino");
  });

  it("falls back to the legacy fiberType field when there's no fibers array", () => {
    expect(fiberDisplay({ fiberType: "Corriedale" })).toBe("Corriedale");
  });

  it("prefers the fibers array over the legacy field when both exist", () => {
    const p = { fibers: [{ type: "Alpaca", pct: 100 }], fiberType: "Merino" };
    expect(fiberDisplay(p)).toBe("Alpaca");
  });

  it("returns an empty string when there's no fibre data at all", () => {
    expect(fiberDisplay({})).toBe("");
    expect(fiberDisplay({ fibers: [] })).toBe("");
    expect(fiberDisplay({ fiberType: "" })).toBe("");
  });

  it("skips blank entries in a blend rather than leaving stray separators", () => {
    const p = { fibers: [{ type: "Merino", pct: 100 }, { type: "", pct: 100 }] };
    expect(fiberDisplay(p)).toBe("Merino");
  });
});

describe("buildPurchaseDate", () => {
  it("builds full, month-only and year-only dates", () => {
    expect(buildPurchaseDate("2024", "3", "7")).toBe("2024-03-07");
    expect(buildPurchaseDate("2024", "11", "")).toBe("2024-11");
    expect(buildPurchaseDate("2024", "", "")).toBe("2024");
  });

  it("returns an empty string when there's no year", () => {
    expect(buildPurchaseDate("", "3", "7")).toBe("");
  });

  it("round-trips through parsePurchaseDate", () => {
    const { y, m, day } = parsePurchaseDate("2023-08-15");
    expect(buildPurchaseDate(y, m, day)).toBe("2023-08-15");
  });
});

describe("loadJSON", () => {
  it("returns the fallback when localStorage isn't available or the key is missing", () => {
    // The test environment has no localStorage, which exercises the catch path
    expect(loadJSON("ww_missing", [])).toEqual([]);
  });

  it("parses stored JSON and falls back on garbage", () => {
    const store = { good: '{"a":1}', bad: "{not json" };
    globalThis.localStorage = { getItem: k => store[k] ?? null };
    try {
      expect(loadJSON("good", null)).toEqual({ a: 1 });
      expect(loadJSON("bad", "fallback")).toBe("fallback");
      expect(loadJSON("absent", 5)).toBe(5);
    } finally {
      delete globalThis.localStorage;
    }
  });
});

describe("escapeHtml", () => {
  it("escapes the characters that can break HTML", () => {
    expect(escapeHtml(`<b>"Tom" & 'Jerry'</b>`)).toBe("&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;");
  });

  it("turns null and undefined into an empty string", () => {
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
    expect(escapeHtml(12)).toBe("12");
  });
});

describe("resizeSection", () => {
  // 4 rows x 5 cols with one purl at row 1, col 2 and something attached to everything
  const build = () => {
    const s = makeSection("Body", 4, 5);
    s.grid[1][2] = { stitch: "purl", yarn: "y1" };
    return {
      ...s,
      completedRows: [1, 3],
      currentRow: 1,
      currentCol: 2,
      rowNotes: { 1: "note" },
      rowRepeats: { 1: { total: 3, done: 1 } },
      mistakeMarkers: { "1_2": "oops" },
      stitchMarkers: ["1_2", "3_4"],
      repeatMarkers: [{ id: "m", rStart: 1, rEnd: 2, cStart: 1, cEnd: 3, label: "Cable" }],
      rowRangeTrackers: [{ id: "t", startDisplay: 1, endDisplay: 3, tickedRows: [1, 3] }],
      repeatBlock: { cStart: 1, cEnd: 3, times: 16 },
      pieces: [{ id: "a", name: "1A", times: null, row: 1, tallies: { 1: 6, 3: 7 }, memos: { 1: "B" } }],
    };
  };

  it("changes nothing when no edge moves", () => {
    const s = build();
    expect({ ...s, ...resizeSection(s, {}) }).toEqual(s);
  });

  it("moves everything along with its stitch when rows and columns are added", () => {
    const r = resizeSection(build(), { dTop: 2, dBottom: 1, dLeft: 3, dRight: 1 });
    expect([r.rows, r.cols]).toEqual([7, 9]);
    expect(r.grid[3][5]).toEqual({ stitch: "purl", yarn: "y1" });
    expect(r.grid.flat().filter((c) => c.stitch !== "empty")).toHaveLength(1);
    expect(r.completedRows).toEqual([3, 5]);
    expect([r.currentRow, r.currentCol]).toEqual([3, 5]);
    expect(r.rowNotes).toEqual({ 3: "note" });
    expect(r.rowRepeats).toEqual({ 3: { total: 3, done: 1 } });
    expect(r.mistakeMarkers).toEqual({ "3_5": "oops" });
    expect(r.stitchMarkers).toEqual(["3_5", "5_7"]);
    expect(r.repeatMarkers[0]).toMatchObject({ rStart: 3, rEnd: 4, cStart: 4, cEnd: 6 });
    // displayed rows 1-3 become 2-4 because a row was added underneath
    expect(r.rowRangeTrackers[0]).toMatchObject({ startDisplay: 2, endDisplay: 4, tickedRows: [3, 5] });
    expect(r.repeatBlock).toEqual({ cStart: 4, cEnd: 6, times: 16 });
    expect(r.pieces[0]).toMatchObject({ row: 3, tallies: { 3: 6, 5: 7 }, memos: { 3: "B" } });
  });

  it("drops only what sat in the removed edges", () => {
    const r = resizeSection(build(), { dBottom: -1, dRight: -2 });
    expect([r.rows, r.cols]).toEqual([3, 3]);
    expect(r.grid[1][2].stitch).toBe("purl");
    expect(r.completedRows).toEqual([1]);
    expect(r.rowNotes).toEqual({ 1: "note" });
    expect(r.mistakeMarkers).toEqual({ "1_2": "oops" });
    expect(r.stitchMarkers).toEqual(["1_2"]);
    expect(r.repeatMarkers[0]).toMatchObject({ rStart: 1, rEnd: 2, cStart: 1, cEnd: 2 });
    expect(r.rowRangeTrackers[0]).toMatchObject({ startDisplay: 1, endDisplay: 2, tickedRows: [1] });
  });

  it("removes markers and trackers that lie entirely in a removed edge", () => {
    const r = resizeSection(build(), { dTop: -3 });
    expect(r.repeatMarkers).toEqual([]);
    expect(r.mistakeMarkers).toEqual({});
    expect(r.rowNotes).toEqual({});
    expect(r.completedRows).toEqual([0]);
    expect(r.currentRow).toBe(0);
  });

  it("keeps the stitches and width of custom-width rows", () => {
    const s = build();
    s.rowWidths = { 0: 7, 2: 3 };
    s.grid[0] = Array.from({ length: 7 }, () => ({ stitch: "knit", yarn: null }));
    s.grid[2] = s.grid[2].slice(0, 3);
    const grown = resizeSection(s, { dTop: 1, dLeft: 1 });
    expect(grown.rowWidths).toEqual({ 1: 8, 3: 4 });
    expect(grown.grid[1].filter((c) => c.stitch === "knit")).toHaveLength(7);
    expect(grown.grid[3]).toHaveLength(4);
    const cropped = resizeSection(s, { dRight: -1 });
    expect(cropped.rowWidths).toEqual({ 0: 6, 2: 3 });
  });

  it("never goes below one row and one column", () => {
    const r = resizeSection(build(), { dTop: -50, dLeft: -50 });
    expect([r.rows, r.cols]).toEqual([1, 1]);
    expect(r.grid).toHaveLength(1);
    expect(r.grid[0]).toHaveLength(1);
  });
});

describe("fitEdges", () => {
  it("trims empty space on all four sides and keeps every stitch, knit included", () => {
    const s = makeSection("Body", 10, 12);
    s.grid[3][4] = { stitch: "purl", yarn: null };
    s.grid[6][8] = { stitch: "knit", yarn: null };
    const edges = fitEdges(s.grid, 10, 12);
    expect(edges).toEqual({ dTop: -3, dBottom: -3, dLeft: -4, dRight: -3 });
    const r = resizeSection(s, edges);
    expect([r.rows, r.cols]).toEqual([4, 5]);
    expect(r.grid[0][0].stitch).toBe("purl");
    expect(r.grid[3][4].stitch).toBe("knit");
  });

  it("counts coloured cells without a stitch as used", () => {
    const grid = createGrid(3, 3);
    grid[1][1] = { stitch: "empty", yarn: "y1" };
    expect(fitEdges(grid, 3, 3)).toEqual({ dTop: -1, dBottom: -1, dLeft: -1, dRight: -1 });
  });

  it("leaves an empty chart alone", () => {
    expect(fitEdges(createGrid(5, 5), 5, 5)).toEqual({ dTop: 0, dBottom: 0, dLeft: 0, dRight: 0 });
  });
});
