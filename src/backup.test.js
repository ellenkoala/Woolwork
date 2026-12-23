import { describe, it, expect } from "vitest";
import { buildBackup, parseBackup, mergeImported, importSummary } from "./backup.js";
import { makeSection, migrateProject } from "./utils.js";
import { makePiece, markRow } from "./pieces.js";

const knit = () => {
  const s = makeSection("Body", 3, 4);
  s.grid[1][2] = { stitch: "custom_x", yarn: "y1" };
  s.pieces = [{ ...markRow(makePiece("1A", 3), 3), memos: { 2: "B" } }];
  s.repeatBlock = { cStart: 1, cEnd: 2, times: 16 };
  return migrateProject({ id: "k1", name: "Blue", yarn: "Wool", needles: "4mm", status: "Active", type: "Garment", sections: [s], activeSectionId: s.id, yarnPalette: [{ id: "y1", name: "A", color: "#112233" }] });
};
const spin = () => ({ id: "s1", name: "Shawl", fibers: [{ type: "Silk", pct: 100 }], plies: 3, photos: [], log: [] });
const stitch = { id: "custom_x", label: "Nupp", symbol: "N", abbr: "N", desc: "", group: "custom" };
const json = JSON.stringify;

describe("backup and import", () => {
  it("brings a knitting project back exactly, with the custom stitches it uses", () => {
    const text = json(buildBackup("knitting", [knit0], [stitch, { ...stitch, id: "custom_unused" }]));
    const r = parseBackup(text, "knitting");
    expect(r.projects).toEqual([knit0]);
    expect(r.customStitches).toEqual([stitch]);
    expect(r.unreadable).toBe(0);
  });
  const knit0 = knit();

  it("brings a spinning project back exactly", () => {
    expect(parseBackup(json(buildBackup("spinning", [spin()])), "spinning").projects).toEqual([spin()]);
  });

  it("reads older backups: one project, or a list", () => {
    expect(parseBackup(json(knit0), "knitting").projects).toEqual([knit0]);
    expect(parseBackup(json([knit0, knit0]), "knitting").projects).toHaveLength(2);
    expect(parseBackup(json(spin()), "spinning").projects).toEqual([spin()]);
  });

  it("explains files it can't use", () => {
    expect(() => parseBackup("<html>", "knitting")).toThrow("isn't a Woolwork backup");
    expect(() => parseBackup(json(spin()), "knitting")).toThrow("Spinning page");
    expect(() => parseBackup(json(knit0), "spinning")).toThrow("Knitting page");
    ["null", "[]", "5", '{"name":"x"}', '[{"brand":"Addi","name":"needle"}]'].forEach((t) => {
      expect(() => parseBackup(t, "knitting")).toThrow("No knitting projects");
      expect(() => parseBackup(t, "spinning")).toThrow("No spinning projects");
    });
  });

  it("repairs incomplete projects and counts unreadable ones", () => {
    const r = parseBackup(json([{ name: "Old", sections: [{ grid: [[{ stitch: "purl" }, null]] }] }, { name: "Broken", sections: [] }]), "knitting");
    expect(r.unreadable).toBe(1);
    expect(r.projects[0]).toMatchObject({ yarn: "", photos: [], sections: [{ rows: 1, cols: 2, currentRow: 0, pieces: [] }] });
    expect(r.projects[0].sections[0].grid[0][1]).toEqual({ stitch: "empty", yarn: null });
  });

  it("adds new projects, skips identical ones and never replaces a changed one", () => {
    const other = { ...knit0, id: "k2", name: "Other" };
    const changed = { ...knit0, notes: "newer" };
    const m = mergeImported([changed], [knit0, other], "knitting");
    expect(m.projects).toHaveLength(3);
    expect(m.projects[2]).toBe(changed);
    expect(m.added.map((p) => p.name)).toEqual(["Blue (imported)", "Other"]);
    expect(new Set(m.projects.map((p) => p.id)).size).toBe(3);

    const again = mergeImported([knit0], [knit0], "knitting");
    expect([again.projects.length, again.skipped]).toEqual([1, 1]);
    expect(importSummary(again, 0)).toBe("Nothing new to import.\n1 project was already here.");
  });
});
