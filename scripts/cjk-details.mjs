// SPDX-License-Identifier: Apache-2.0
// Build the card details file in Simplified Chinese ("zh") or Japanese ("ja") for the tooltip's
// details panel, from the English details file, into a folder OUTSIDE this repository:
//
//   node scripts/cjk-details.mjs --lang zh --details <English details-<sha8>.json> \
//     --ygocdb <ygocdb cards.zip or its cards.json> --catalog <release catalog.json> --out <folder>
//   node scripts/cjk-details.mjs --lang ja --details <English details-<sha8>.json> \
//     --ja-cdb <locales/ja-JP/cards.cdb> --ygocdb <…> --catalog <release catalog.json> --out <folder>
//
// It writes <out>/data/details-<lang>-<first 8 hex digits of its SHA-256>.json in the shape of
// scripts/localized-details.mjs's files (src/details/details.ts): the English file's rows (same
// cards, frames and stats) with, for each card the source has, its name (`names`), its text, and
// its type line and attribute worded with the terms below; English where the source lacks the
// card. It prints the `details<Lang>` entry for cdn/SETTINGS.md.
//
// Sources:
//   zh  ygocdb (https://ygocdb.com/api/v0/cards.zip): `cn_name`, `text.desc`, `text.pdesc`. These
//       are the ygocdb community's Simplified Chinese texts, not all of them printed by Konami.
//   ja  MyCard's ygopro-database (https://github.com/mycard/ygopro-database, locales/ja-JP/cards.cdb,
//       its `texts` table, read with node:sqlite): `name`, `desc`, the Japanese printed text.
// A card is looked up by its own passcode, then its original card's for an alternate artwork
// (the catalog's `printingOf`), then the passcode ygocdb gives the card's English name.
//
// Like localized-details.mjs, a language is built only once its words have been checked against
// Konami's database on the 24-card sample (`checked` below); --draft builds an unchecked one,
// never to be published. Card names and texts are the rights holder's: the file is never written
// inside this repository (the script refuses), committed or put in the extension's package.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { inflateRawSync } from "node:zlib";

import { insideRepository } from "./card-details.mjs";

/** The panel accepts at most this much text (src/details/details.ts MAX_TEXT). */
export const MAX_TEXT = 4000;

const zhRaces = {
  Warrior: "战士", Machine: "机械", Fiend: "恶魔", Dragon: "龙", Spellcaster: "魔法师", Fairy: "天使", Beast: "兽",
  "Winged Beast": "鸟兽", Cyberse: "电子界", Aqua: "水", Zombie: "不死", Insect: "昆虫", Rock: "岩石", "Beast-Warrior": "兽战士",
  Plant: "植物", Psychic: "念动力", Reptile: "爬虫类", Pyro: "炎", Thunder: "雷", Dinosaur: "恐龙", Fish: "鱼", "Sea Serpent": "海龙",
  Wyrm: "幻龙", Illusion: "幻想魔", "Divine-Beast": "幻神兽", "Creator God": "创造神",
};
const jaRaces = {
  Warrior: "戦士", Machine: "機械", Fiend: "悪魔", Dragon: "ドラゴン", Spellcaster: "魔法使い", Fairy: "天使", Beast: "獣",
  "Winged Beast": "鳥獣", Cyberse: "サイバース", Aqua: "水", Zombie: "アンデット", Insect: "昆虫", Rock: "岩石", "Beast-Warrior": "獣戦士",
  Plant: "植物", Psychic: "サイキック", Reptile: "爬虫類", Pyro: "炎", Thunder: "雷", Dinosaur: "恐竜", Fish: "魚", "Sea Serpent": "海竜",
  Wyrm: "幻竜", Illusion: "幻想魔", "Divine-Beast": "幻神獣", "Creator God": "創造神",
};
const suffixed = (races, suffix) => Object.fromEntries(Object.entries(races).map(([k, v]) => [k, `${v}${suffix}`]));

/** Each language's words: the type line's parts, spell and trap types, attributes, the stats
 *  line's labels, the Pendulum headings, and the credit the file carries. */
export const CJK_TERMS = {
  zh: {
    /** The date these words were checked against Konami's database (24 cards), or null. */
    checked: null,
    separator: "／",
    monsterParts: {
      ...suffixed(zhRaces, "族"),
      Normal: "通常", Effect: "效果", Tuner: "调整", Fusion: "融合", Ritual: "仪式", Synchro: "同调", Xyz: "超量", Link: "连接",
      Pendulum: "灵摆", Flip: "反转", Gemini: "二重", Spirit: "灵魂", Union: "同盟", Toon: "卡通",
    },
    spellTrap: {
      "Normal Spell": "通常魔法", "Quick-Play Spell": "速攻魔法", "Continuous Spell": "永续魔法", "Field Spell": "场地魔法",
      "Equip Spell": "装备魔法", "Ritual Spell": "仪式魔法", "Normal Trap": "通常陷阱", "Continuous Trap": "永续陷阱", "Counter Trap": "反击陷阱",
    },
    attributes: { DARK: "暗", LIGHT: "光", EARTH: "地", WATER: "水", FIRE: "炎", WIND: "风", DIVINE: "神" },
    labels: { level: "等级", rank: "阶级", link: "LINK", scale: "灵摆刻度", atk: "ATK", def: "DEF" },
    headings: { pendulum: "灵摆效果", monster: "怪兽效果" },
    attribution:
      "Simplified Chinese card names and texts: ygocdb (https://ygocdb.com), the YGOPro community's card database (its translations). Type lines and attributes worded with the terms printed on Simplified Chinese cards. Yu-Gi-Oh! card names and texts belong to Konami.",
  },
  ja: {
    checked: null,
    separator: "／",
    monsterParts: {
      ...suffixed(jaRaces, "族"),
      Normal: "通常", Effect: "効果", Tuner: "チューナー", Fusion: "融合", Ritual: "儀式", Synchro: "シンクロ", Xyz: "エクシーズ", Link: "リンク",
      Pendulum: "ペンデュラム", Flip: "リバース", Gemini: "デュアル", Spirit: "スピリット", Union: "ユニオン", Toon: "トゥーン",
    },
    spellTrap: {
      "Normal Spell": "通常魔法", "Quick-Play Spell": "速攻魔法", "Continuous Spell": "永続魔法", "Field Spell": "フィールド魔法",
      "Equip Spell": "装備魔法", "Ritual Spell": "儀式魔法", "Normal Trap": "通常罠", "Continuous Trap": "永続罠", "Counter Trap": "カウンター罠",
    },
    attributes: { DARK: "闇", LIGHT: "光", EARTH: "地", WATER: "水", FIRE: "炎", WIND: "風", DIVINE: "神" },
    labels: { level: "レベル", rank: "ランク", link: "リンク", scale: "Pスケール", atk: "ATK", def: "DEF" },
    headings: { pendulum: "ペンデュラム効果", monster: "モンスター効果" },
    attribution:
      "Japanese card names and texts: MyCard ygopro-database (https://github.com/mycard/ygopro-database), locales/ja-JP. Type lines and attributes worded with the terms printed on Japanese cards. Yu-Gi-Oh! card names and texts belong to Konami.",
  },
};

/** A text as the panel shows it: "\n" line breaks, no blank runs, trimmed; null when empty. */
export function cleanText(value) {
  if (typeof value !== "string") return null;
  const s = value
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return s.length > 0 ? s : null;
}

/** One card's type line in the language's words, or null when a part is not in the table. */
export function localType(row, terms) {
  const [frame, , type] = row;
  if (typeof type !== "string") return null;
  if (frame === "spell" || frame === "trap") return terms.spellTrap[type] ?? null;
  const parts = type.split(" / ").map((p) => terms.monsterParts[p]);
  return parts.every((p) => typeof p === "string") ? parts.join(terms.separator) : null;
}

/** ygocdb's cards.json as { passcode: { name, text, pendulum } }. */
export function ygocdbEntries(json) {
  const out = new Map();
  for (const entry of Object.values(json ?? {})) {
    if (!entry || typeof entry !== "object" || !Number.isInteger(entry.id)) continue;
    const id = String(entry.id);
    if (out.has(id)) continue;
    const name = typeof entry.cn_name === "string" && entry.cn_name.trim() ? entry.cn_name.trim() : typeof entry.sc_name === "string" && entry.sc_name.trim() ? entry.sc_name.trim() : null;
    out.set(id, { name, text: cleanText(entry.text?.desc), pendulum: cleanText(entry.text?.pdesc) });
  }
  return out;
}

/** MyCard's ja-JP `texts` rows ({ id, name, desc }) as { passcode: { name, text, pendulum } }.
 *  Its Pendulum cards put the scale line, the Pendulum effect and 【モンスター効果】 (or
 *  【フレーバーテキスト】) in one text: they are split here. */
export function jaEntries(rows) {
  const out = new Map();
  for (const row of rows) {
    if (!row || !Number.isInteger(Number(row.id))) continue;
    const id = String(Number(row.id));
    if (out.has(id)) continue;
    let desc = cleanText(row.desc);
    let pendulum = null;
    if (desc && /^【[ＰP]スケール/.test(desc)) {
      const body = desc.replace(/^【[ＰP]スケール[^\n]*\n?/, "");
      const split = body.split(/\n?【(?:モンスター効果|フレーバーテキスト)】\n?/);
      if (split.length >= 2) {
        pendulum = cleanText(split[0]);
        desc = cleanText(split.slice(1).join("\n"));
      } else {
        desc = cleanText(body);
      }
    }
    out.set(id, { name: typeof row.name === "string" && row.name.trim() ? row.name.trim() : null, text: desc, pendulum });
  }
  return out;
}

/** { card id: passcode } for each catalog card whose English name ygocdb knows: the last way to
 *  find a card whose own and original passcodes the source does not have. */
export function nameAliases(catalog, ygocdbJson) {
  const byName = new Map();
  for (const entry of Object.values(ygocdbJson ?? {})) {
    if (entry && typeof entry.en_name === "string" && Number.isInteger(entry.id) && !byName.has(entry.en_name)) byName.set(entry.en_name, String(entry.id));
  }
  const out = {};
  for (const card of Array.isArray(catalog?.cards) ? catalog.cards : []) {
    const id = card && typeof card.name === "string" ? byName.get(card.name) : undefined;
    if (id && id !== card.id) out[card.id] = id;
  }
  return out;
}

/** The card's text in the language, under the English file's Pendulum headings; null if none. */
function localText(entry, englishText, terms) {
  if (!entry?.text) return null;
  if (typeof englishText === "string" && /\[ Pendulum Effect \]/.test(englishText)) {
    if (!entry.pendulum) return null;
    return `[ ${terms.headings.pendulum} ]\n${entry.pendulum}\n\n[ ${terms.headings.monster} ]\n${entry.text}`;
  }
  return entry.text;
}

/** Build one language's file from the English file's rows and the source's entries. */
export function buildCjkDetails({ lang, english, entries, originals = {}, aliases = {} }) {
  const terms = CJK_TERMS[lang];
  if (!terms) throw new Error(`no terms for language ${lang}`);
  const rows = english?.cards;
  if (!rows || typeof rows !== "object") throw new Error("the English details file has no cards");
  const cards = {};
  const names = {};
  const report = { cards: 0, text: { local: 0, english: 0 }, name: { local: 0, none: 0 }, type: { local: 0, english: 0 } };
  for (const [id, row] of Object.entries(rows)) {
    if (!Array.isArray(row)) continue;
    report.cards += 1;
    const entry =
      entries.get(id) ??
      (Object.hasOwn(originals, id) ? entries.get(originals[id]) : undefined) ??
      (Object.hasOwn(aliases, id) ? entries.get(aliases[id]) : undefined) ??
      null;
    const out = [...row];
    const text = localText(entry, row[1], terms);
    if (text && text.length <= MAX_TEXT) {
      out[1] = text;
      report.text.local += 1;
    } else report.text.english += 1;
    const type = localType(row, terms);
    if (type) {
      out[2] = type;
      report.type.local += 1;
    } else report.type.english += 1;
    if (typeof row[3] === "string" && terms.attributes[row[3]]) out[3] = terms.attributes[row[3]];
    cards[id] = out;
    if (entry?.name && entry.name.length <= 120) {
      names[id] = entry.name;
      report.name.local += 1;
    } else report.name.none += 1;
  }
  return { file: { schemaVersion: 1, lang, attribution: terms.attribution, labels: terms.labels, names, cards }, report };
}

/** { alternate id: original id } for every catalog card with a `printingOf`, to the chain's end. */
export function artOriginals(catalog) {
  const cards = Array.isArray(catalog?.cards) ? catalog.cards : [];
  const parent = new Map();
  for (const card of cards) {
    if (card && typeof card.id === "string" && typeof card.printingOf === "string" && card.printingOf !== card.id) parent.set(card.id, card.printingOf);
  }
  const out = {};
  for (const id of parent.keys()) {
    let root = id;
    const seen = new Set([root]);
    while (parent.has(root) && !seen.has(parent.get(root))) {
      root = parent.get(root);
      seen.add(root);
    }
    if (root !== id) out[id] = root;
  }
  return out;
}

/** The file's bytes, its SHA-256 and its versioned path under the output folder. */
export function cjkBytes(file) {
  const bytes = Buffer.from(JSON.stringify(file), "utf-8");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { bytes, sha256, path: `data/details-${file.lang}-${sha256.slice(0, 8)}.json` };
}

/** One file of a zip archive (stored or deflated), by name; null when it is not there. */
export function readZipEntry(buf, wanted) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("not a zip archive");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("bad zip central directory");
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLength = buf.readUInt16LE(p + 28);
    const extraLength = buf.readUInt16LE(p + 30);
    const commentLength = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf-8", p + 46, p + 46 + nameLength);
    p += 46 + nameLength + extraLength + commentLength;
    if (name !== wanted) continue;
    if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error("bad zip local header");
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    if (method === 0) return Buffer.from(data);
    if (method === 8) return inflateRawSync(data);
    throw new Error(`zip method ${method} not supported`);
  }
  return null;
}

/** ygocdb's cards.json, from the zip it is served in or from the file itself. */
export function readYgocdb(bytes) {
  const json = bytes.readUInt32LE(0) === 0x04034b50 ? readZipEntry(bytes, "cards.json") : bytes;
  if (!json) throw new Error("the zip has no cards.json");
  return JSON.parse(json.toString("utf-8"));
}

/** The `texts` rows of a cards.cdb (SQLite) file. */
async function readCdb(path) {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    return db.prepare("SELECT id, name, desc FROM texts").all();
  } finally {
    db.close();
  }
}

async function main() {
  const { values } = parseArgs({
    options: { lang: { type: "string" }, details: { type: "string" }, ygocdb: { type: "string" }, "ja-cdb": { type: "string" }, catalog: { type: "string" }, out: { type: "string" }, draft: { type: "boolean" } },
  });
  const usage = "usage: node scripts/cjk-details.mjs --lang zh|ja --details <English details file> --ygocdb <cards.zip or cards.json> [--ja-cdb <ja-JP cards.cdb>] --catalog <release catalog.json> --out <folder outside the repository> [--draft]";
  if (!values.lang || !values.details || !values.ygocdb || !values.catalog || !values.out || (values.lang === "ja" && !values["ja-cdb"])) {
    console.error(usage);
    process.exit(2);
  }
  const root = fileURLToPath(new URL("..", import.meta.url));
  if (insideRepository(values.out, root)) {
    console.error(`--out ${values.out} is inside the repository: card text must never be written here. Choose a folder outside it.`);
    process.exit(2);
  }
  const terms = CJK_TERMS[values.lang];
  if (!terms) {
    console.error(`--lang ${values.lang}: zh or ja`);
    process.exit(2);
  }
  if (!terms.checked && !values.draft) {
    console.error(`--lang ${values.lang}: its words in scripts/cjk-details.mjs are not yet checked against Konami's database (24-card sample). Check them and set \`checked\`, or pass --draft for a file that is not to be published.`);
    process.exit(2);
  }
  if (!terms.checked) console.warn(`DRAFT: ${values.lang}'s words are not checked against Konami's database. Do not publish this file.`);
  const read = (p) => JSON.parse(readFileSync(p, "utf-8"));
  const ygocdb = readYgocdb(readFileSync(values.ygocdb));
  const catalog = read(values.catalog);
  const entries = values.lang === "zh" ? ygocdbEntries(ygocdb) : jaEntries(await readCdb(resolve(values["ja-cdb"])));
  const { file, report } = buildCjkDetails({ lang: values.lang, english: read(values.details), entries, originals: artOriginals(catalog), aliases: nameAliases(catalog, ygocdb) });
  const { bytes, sha256, path } = cjkBytes(file);
  const target = join(resolve(values.out), path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes);
  const pct = (n) => `${n} (${((100 * n) / report.cards).toFixed(1)} %)`;
  console.log(target);
  console.log(`  ${report.cards} cards; text in ${values.lang} ${pct(report.text.local)}, English ${pct(report.text.english)}; names ${pct(report.name.local)}; type lines ${pct(report.type.local)}`);
  const key = `details${values.lang.charAt(0).toUpperCase()}${values.lang.slice(1)}`;
  console.log(`  settings entry: "${key}": ${JSON.stringify({ path, sha256 })}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
