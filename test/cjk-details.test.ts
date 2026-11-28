// SPDX-License-Identifier: Apache-2.0
// scripts/cjk-details.mjs: the Simplified Chinese and Japanese details files from the English one,
// ygocdb's list and MyCard's Japanese texts (made-up cards and invented Chinese and Japanese; no real
// card's text is in this repository).
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { spawnSync } from "node:child_process";

import { describe, expect, it } from "vitest";

// @ts-expect-error plain JavaScript build scripts
import * as cjkModule from "../scripts/cjk-details.mjs";
import { detailLines, detailsFor, localName, parseDetailsFile } from "../src/details/details.js";

type Row = unknown[];
type Entries = Map<string, { name: string | null; text: string | null; pendulum: string | null }>;
const cjk = cjkModule as {
  CJK_TERMS: Record<string, { checked: string | null; labels: Record<string, string> }>;
  MAX_TEXT: number;
  buildCjkDetails(args: { lang: string; english: { cards: Record<string, Row> }; entries: Entries; originals?: Record<string, string>; aliases?: Record<string, string> }): {
    file: { lang: string; names: Record<string, string>; cards: Record<string, Row>; labels: Record<string, string>; attribution: string };
    report: { cards: number; text: { local: number; english: number }; name: { local: number; none: number }; type: { local: number; english: number } };
  };
  ygocdbEntries(json: unknown): Entries;
  jaEntries(rows: Array<{ id: number; name: string; desc: string }>): Entries;
  nameAliases(catalog: unknown, ygocdb: unknown): Record<string, string>;
  artOriginals(catalog: unknown): Record<string, string>;
  cjkBytes(file: unknown): { bytes: Buffer; sha256: string; path: string };
  readZipEntry(buf: Buffer, name: string): Buffer | null;
  readYgocdb(bytes: Buffer): unknown;
};

/** A made-up English details file. */
const ENGLISH = {
  schemaVersion: 1,
  cards: {
    "30000001": ["normal", "Invented English lore.", "Dragon / Normal", "LIGHT", 8, 3000, 2500],
    "30000002": ["effect", "Invented English effect.", "Zombie / Tuner / Effect", "FIRE", 3, 0, 1800],
    "30000003": ["effect_pendulum", "[ Pendulum Effect ]\nInvented scale line.\n\n[ Monster Effect ]\nInvented monster line.", "Fiend / Pendulum / Effect", "DARK", 8, 1800, 2600, 6],
    "30000004": ["spell", "Invented quick spell.", "Quick-Play Spell"],
    "30000005": ["trap", "Invented counter trap.", "Counter Trap"],
    "30000006": ["normal", "Invented printing's English.", "Spellcaster / Normal", "DARK", 7, 2500, 2100],
    "30000007": ["effect", "Only in English.", "Warrior / Effect", "EARTH", 4, 1000, 1000],
    "30000008": ["effect", "A type part no table has.", "Warrior / Monster", "EARTH", 4, 1000, 1000],
  } as Record<string, Row>,
};

/** A made-up ygocdb list, keyed by Konami id as ygocdb serves it. */
const YGOCDB = {
  "1": { cid: 1, id: 30000001, cn_name: "测试龙", en_name: "Test Dragon", text: { pdesc: "", desc: "虚构的第一行。\r\n虚构的第二行。" } },
  "2": { cid: 2, id: 30000002, cn_name: "测试调整", en_name: "Test Tuner", text: { pdesc: "", desc: "虚构的效果。" } },
  "3": { cid: 3, id: 30000003, cn_name: "测试灵摆", en_name: "Test Pendulum", text: { pdesc: "虚构的刻度效果。", desc: "虚构的怪兽效果。" } },
  "4": { cid: 4, id: 30000004, sc_name: "测试速攻", en_name: "Test Quick", text: { pdesc: "", desc: "虚构的速攻魔法。" } },
  "9": { cid: 9, id: 30000099, cn_name: "测试魔法师", en_name: "Test Spellcaster", text: { pdesc: "", desc: "虚构的原画卡。" } },
  broken: { cid: 10 },
};

/** A made-up release catalog: 30000006 is another artwork of 30000098, which ygocdb lists by name. */
const CATALOG = {
  cards: [
    { id: "30000006", name: "Test Spellcaster", printingOf: "30000098" },
    { id: "30000098", name: "Test Spellcaster", printingOf: null },
    { id: "30000001", name: "Test Dragon", printingOf: null },
  ],
};

describe("the sources", () => {
  it("reads ygocdb by passcode, \\r\\n as new lines, sc_name when cn_name is missing", () => {
    const e = cjk.ygocdbEntries(YGOCDB);
    expect(e.get("30000001")).toEqual({ name: "测试龙", text: "虚构的第一行。\n虚构的第二行。", pendulum: null });
    expect(e.get("30000003")).toEqual({ name: "测试灵摆", text: "虚构的怪兽效果。", pendulum: "虚构的刻度效果。" });
    expect(e.get("30000004")?.name).toBe("测试速攻");
    expect(e.size).toBe(5);
  });

  it("splits MyCard's Japanese Pendulum text into its two effects, without the scale line", () => {
    const e = cjk.jaEntries([
      { id: 30000003, name: "テスト・ペンデュラム", desc: "【Ｐスケール：青６／赤６】\r\n架空のＰ効果。\r\n【モンスター効果】\r\n架空のモンスター効果。" },
      { id: 30000010, name: "テスト・通常ペンデュラム", desc: "【Ｐスケール：青１／赤１】\r\n架空のＰ効果。\r\n【フレーバーテキスト】\r\n架空のフレーバー。" },
      { id: 30000001, name: "テストの竜", desc: "架空の説明。" },
    ]);
    expect(e.get("30000003")).toEqual({ name: "テスト・ペンデュラム", text: "架空のモンスター効果。", pendulum: "架空のＰ効果。" });
    expect(e.get("30000010")).toEqual({ name: "テスト・通常ペンデュラム", text: "架空のフレーバー。", pendulum: "架空のＰ効果。" });
    expect(e.get("30000001")?.pendulum).toBeNull();
  });

  it("follows the catalog's printingOf to the original card, and ygocdb's English names", () => {
    expect(cjk.artOriginals(CATALOG)).toEqual({ "30000006": "30000098" });
    expect(cjk.artOriginals({ cards: [{ id: "a", printingOf: "b" }, { id: "b", printingOf: "a" }] })).toHaveProperty("a");
    expect(cjk.nameAliases(CATALOG, YGOCDB)).toEqual({ "30000006": "30000099", "30000098": "30000099" });
  });

  it("reads ygocdb's cards.json from its zip (deflated or stored) or as it is", () => {
    const zip = (name: string, data: Buffer, method: 0 | 8): Buffer => {
      const body = method === 8 ? deflateRawSync(data) : data;
      const n = Buffer.from(name);
      const local = Buffer.alloc(30);
      local.writeUInt32LE(0x04034b50, 0);
      local.writeUInt16LE(method, 8);
      local.writeUInt32LE(body.length, 18);
      local.writeUInt32LE(data.length, 22);
      local.writeUInt16LE(n.length, 26);
      const central = Buffer.alloc(46);
      central.writeUInt32LE(0x02014b50, 0);
      central.writeUInt16LE(method, 10);
      central.writeUInt32LE(body.length, 20);
      central.writeUInt32LE(data.length, 24);
      central.writeUInt16LE(n.length, 28);
      const eocd = Buffer.alloc(22);
      eocd.writeUInt32LE(0x06054b50, 0);
      eocd.writeUInt16LE(1, 8);
      eocd.writeUInt16LE(1, 10);
      eocd.writeUInt32LE(46 + n.length, 12);
      eocd.writeUInt32LE(30 + n.length + body.length, 16);
      return Buffer.concat([local, n, body, central, n, eocd]);
    };
    const data = Buffer.from(JSON.stringify(YGOCDB));
    expect(cjk.readYgocdb(zip("cards.json", data, 8))).toEqual(YGOCDB);
    expect(cjk.readYgocdb(zip("cards.json", data, 0))).toEqual(YGOCDB);
    expect(cjk.readYgocdb(data)).toEqual(YGOCDB);
    expect(cjk.readZipEntry(zip("cards.json", data, 8), "other.json")).toBeNull();
    expect(() => cjk.readYgocdb(zip("other.json", data, 8))).toThrow(/no cards.json/);
  });
});

describe("the Simplified Chinese file", () => {
  const { file, report } = cjk.buildCjkDetails({
    lang: "zh",
    english: ENGLISH,
    entries: cjk.ygocdbEntries(YGOCDB),
    originals: cjk.artOriginals(CATALOG),
    aliases: cjk.nameAliases(CATALOG, YGOCDB),
  });

  it("has the English file's cards, frames and stats, in Chinese words", () => {
    expect(Object.keys(file.cards)).toEqual(Object.keys(ENGLISH.cards));
    expect(file.cards["30000001"]).toEqual(["normal", "虚构的第一行。\n虚构的第二行。", "龙族／通常", "光", 8, 3000, 2500]);
    expect(file.cards["30000002"]!.slice(2, 4)).toEqual(["不死族／调整／效果", "炎"]);
    expect(file.cards["30000004"]).toEqual(["spell", "虚构的速攻魔法。", "速攻魔法"]);
    expect(file.cards["30000005"]).toEqual(["trap", "Invented counter trap.", "反击陷阱"]);
    expect(file.names["30000001"]).toBe("测试龙");
  });

  it("puts a Pendulum card's two effects under the Chinese headings", () => {
    expect(file.cards["30000003"]![1]).toBe("[ 灵摆效果 ]\n虚构的刻度效果。\n\n[ 怪兽效果 ]\n虚构的怪兽效果。");
    expect(file.cards["30000003"]!.slice(2)).toEqual(["恶魔族／灵摆／效果", "暗", 8, 1800, 2600, 6]);
  });

  it("finds an alternate artwork through its English name when neither passcode is listed", () => {
    expect(file.names["30000006"]).toBe("测试魔法师");
  });

  it("keeps English for a card the source lacks, and a type line with a part not in the table", () => {
    expect(file.cards["30000007"]!.slice(1, 3)).toEqual(["Only in English.", "战士族／效果"]);
    expect(file.names).not.toHaveProperty("30000007");
    expect(file.cards["30000008"]![2]).toBe("Warrior / Monster");
    expect(report).toMatchObject({ cards: 8, text: { local: 5, english: 3 }, type: { local: 7, english: 1 } });
  });

  it("is read by the tooltip as a Chinese file: names, labels and the stats line", () => {
    const { bytes, sha256, path } = cjk.cjkBytes(file);
    expect(path).toBe(`data/details-zh-${sha256.slice(0, 8)}.json`);
    const table = parseDetailsFile(JSON.parse(bytes.toString("utf-8")))!;
    expect(table.lang).toBe("zh");
    expect(localName(table, "30000001")).toBe("测试龙");
    expect(table.labels.level).toBe("等级");
    expect(detailLines(detailsFor(table, "30000001")!, table.labels).stats).toBe("光 · 等级 8");
    expect(detailLines(detailsFor(table, "30000003")!, table.labels).stats).toBe("暗 · 等级 8 · 灵摆刻度 6");
  });

  it("leaves English a text longer than the panel takes", () => {
    const long = new Map([["30000001", { name: "测试龙", text: "长".repeat(cjk.MAX_TEXT + 1), pendulum: null }]]) as Entries;
    expect(cjk.buildCjkDetails({ lang: "zh", english: ENGLISH, entries: long }).file.cards["30000001"]![1]).toBe("Invented English lore.");
  });
});

describe("the Japanese file", () => {
  it("uses Japanese words for types, attributes and labels", () => {
    const entries = cjk.jaEntries([{ id: 30000001, name: "テストの竜", desc: "架空の説明。" }, { id: 30000005, name: "テストの罠", desc: "架空のカウンター罠。" }]);
    const { file } = cjk.buildCjkDetails({ lang: "ja", english: ENGLISH, entries });
    expect(file.cards["30000001"]).toEqual(["normal", "架空の説明。", "ドラゴン族／通常", "光", 8, 3000, 2500]);
    expect(file.cards["30000005"]).toEqual(["trap", "架空のカウンター罠。", "カウンター罠"]);
    expect(file.cards["30000002"]![2]).toBe("アンデット族／チューナー／効果");
    expect(file.labels).toMatchObject({ level: "レベル", rank: "ランク", link: "リンク" });
  });
});

describe("the command", () => {
  it("refuses a language not yet checked without --draft, and builds a draft outside the repository", () => {
    expect(cjk.CJK_TERMS.zh!.checked).toBeNull();
    const dir = mkdtempSync(join(tmpdir(), "cjk-details-"));
    try {
      writeFileSync(join(dir, "en.json"), JSON.stringify(ENGLISH));
      writeFileSync(join(dir, "ygocdb.json"), JSON.stringify(YGOCDB));
      writeFileSync(join(dir, "catalog.json"), JSON.stringify(CATALOG));
      const args = ["scripts/cjk-details.mjs", "--lang", "zh", "--details", join(dir, "en.json"), "--ygocdb", join(dir, "ygocdb.json"), "--catalog", join(dir, "catalog.json"), "--out", join(dir, "out")];
      const refused = spawnSync(process.execPath, args, { encoding: "utf-8" });
      expect(refused.status).toBe(2);
      expect(refused.stderr).toMatch(/not yet checked/);
      const draft = spawnSync(process.execPath, [...args, "--draft"], { encoding: "utf-8" });
      expect(draft.status).toBe(0);
      expect(draft.stdout).toMatch(/"detailsZh": \{"path":"data\/details-zh-[0-9a-f]{8}\.json","sha256":"[0-9a-f]{64}"\}/);
      const inside = spawnSync(process.execPath, [...args.slice(0, -1), "test-out", "--draft"], { encoding: "utf-8" });
      expect(inside.status).toBe(2);
      expect(inside.stderr).toMatch(/inside the repository/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
