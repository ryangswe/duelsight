// @vitest-environment happy-dom
// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { PROJECT_URL, RUNTIME_URL, UPDATE_URL_PREFIX } from "../src/constants.js";
import { CONFIG } from "./helpers/fork.js";
import { initPopup } from "../src/popup/view.js";
import { languageName, languageOptions } from "../src/popup/card-language-control.js";
import { LAST_GOOD_KEY } from "../vendor/cardvision-browser/host-settings.js";
import { memoryStorage } from "./helpers/memory-storage.js";

const HTML = `<main class="panel"><span id="name"></span><button id="enabled" role="switch" aria-checked="false" aria-busy="true" disabled></button>
<button id="details" role="switch" aria-checked="false" aria-busy="true" disabled></button>
<button id="keep-card" role="switch" aria-checked="false" aria-busy="true" disabled></button>
<div class="picker"><select id="card-language" aria-busy="true" disabled></select></div>
<input id="card-size" type="range" disabled><output id="card-size-value"></output>
<p id="update" hidden><a id="update-link"></a><button id="update-dismiss"></button></p>
<a id="project"></a><a id="runtime"></a></main>`;

const settle = () => new Promise((r) => setTimeout(r, 0));
const listenersOf = () => {
  const listeners: Array<(c: Record<string, unknown>, a: string) => void> = [];
  return { listeners, onChanged: { addListener: (l: (c: Record<string, unknown>, a: string) => void) => void listeners.push(l) } };
};

beforeEach(() => {
  document.body.innerHTML = HTML;
});

describe("popup", () => {
  it("is one switch: it shows the master switch and turns it off and on", async () => {
    const local = memoryStorage();
    const { listeners, onChanged } = listenersOf();
    initPopup({ doc: document, local, onChanged, version: "0.1.0" });
    await settle();
    const toggle = document.getElementById("enabled")!;
    expect(toggle.getAttribute("role")).toBe("switch");
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    toggle.click();
    await settle();
    expect(local.data.enabled).toBe(false);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    toggle.click();
    await settle();
    expect(local.data.enabled).toBe(true);
    expect(listeners).toHaveLength(1);
  });

  it("holds the switch until the stored state is read: no press, then no slide into place", async () => {
    const local = memoryStorage({ enabled: false });
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const slow = { ...local, get: async (k: string | string[] | null) => (await gate, local.get(k)), set: local.set };
    initPopup({ doc: document, local: slow, onChanged: listenersOf().onChanged, version: "0.1.0" });
    const toggle = document.getElementById("enabled") as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    toggle.disabled = false; // even if the press got through, it must not act on an unread state
    toggle.click();
    toggle.disabled = true;
    await settle();
    expect(local.data.enabled).toBe(false);
    expect(toggle.hasAttribute("data-ready")).toBe(false);
    release();
    await settle();
    await settle();
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(toggle.disabled).toBe(false);
    expect(toggle.hasAttribute("aria-busy")).toBe(false);
    await new Promise((r) => setTimeout(r, 50));
    expect(toggle.hasAttribute("data-ready")).toBe(true);
    toggle.click();
    await settle();
    expect(local.data.enabled).toBe(true);
  });

  it("shows the default (on) and enables the switch when the storage cannot be read", async () => {
    const local = memoryStorage();
    const broken = { ...local, get: async () => Promise.reject(new Error("storage unavailable")), set: local.set };
    initPopup({ doc: document, local: broken, onChanged: listenersOf().onChanged, version: "0.1.0" });
    await settle();
    await settle();
    const toggle = document.getElementById("enabled") as HTMLButtonElement;
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(toggle.disabled).toBe(false);
  });

  it("turns transitions on only after the first state has been drawn, and never for reduced motion", async () => {
    const css = readFileSync(resolve(process.cwd(), "static/popup.css"), "utf-8");
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/\.switch\[data-ready\] \.knob[^{]*\{ transition: none; \}/);
    const frames: Array<() => void> = [];
    const win = document.defaultView as Window & typeof globalThis;
    const original = win.requestAnimationFrame;
    win.requestAnimationFrame = (f: FrameRequestCallback) => (frames.push(() => f(0)), frames.length);
    try {
      document.body.innerHTML = HTML.replace('aria-busy="true" disabled></button>', 'aria-busy="true" disabled><span class="knob"></span></button>');
      initPopup({ doc: document, local: memoryStorage(), onChanged: listenersOf().onChanged, version: "0.1.0" });
      await settle();
      const toggle = document.getElementById("enabled")!;
      expect(toggle.getAttribute("aria-checked")).toBe("true");
      expect(toggle.hasAttribute("data-ready")).toBe(false);
      // One animation frame at a time (each switch waits two of them).
      const nextFrame = () => frames.splice(0).forEach((f) => f());
      nextFrame();
      expect(toggle.hasAttribute("data-ready")).toBe(false);
      nextFrame();
      expect(toggle.hasAttribute("data-ready")).toBe(true);
      expect(document.getElementById("details")!.hasAttribute("data-ready")).toBe(true);
    } finally {
      win.requestAnimationFrame = original;
    }
  });

  it("follows the switch when it changes elsewhere", async () => {
    const local = memoryStorage();
    const { listeners, onChanged } = listenersOf();
    initPopup({ doc: document, local, onChanged, version: "0.1.0" });
    await settle();
    local.data.enabled = false;
    listeners[0]!({ enabled: { newValue: false } }, "local");
    await settle();
    expect(document.getElementById("enabled")!.getAttribute("aria-checked")).toBe("false");
  });

  it("shows the stored card size on its dial, 70 % to 130 % in steps of 10 %, 100 % by default", async () => {
    initPopup({ doc: document, local: memoryStorage(), onChanged: listenersOf().onChanged, version: "0.1.0" });
    const slider = document.getElementById("card-size") as HTMLInputElement;
    expect([slider.min, slider.max, slider.step]).toEqual(["70", "130", "10"]);
    await settle();
    expect(slider.disabled).toBe(false);
    expect(slider.value).toBe("100");
    expect(document.getElementById("card-size-value")!.textContent).toBe("100%");
    expect(slider.getAttribute("aria-valuetext")).toBe("100%");

    document.body.innerHTML = HTML;
    initPopup({ doc: document, local: memoryStorage({ cardSize: 120 }), onChanged: listenersOf().onChanged, version: "0.1.0" });
    await settle();
    expect((document.getElementById("card-size") as HTMLInputElement).value).toBe("120");
    expect(document.getElementById("card-size-value")!.textContent).toBe("120%");

    // A stored value out of range or between steps is shown clamped and stepped.
    document.body.innerHTML = HTML;
    initPopup({ doc: document, local: memoryStorage({ cardSize: 500 }), onChanged: listenersOf().onChanged, version: "0.1.0" });
    await settle();
    expect(document.getElementById("card-size-value")!.textContent).toBe("130%");
  });

  it("stores each step of the dial at once, and follows a change made elsewhere", async () => {
    const local = memoryStorage();
    const { listeners, onChanged } = listenersOf();
    initPopup({ doc: document, local, onChanged, version: "0.1.0" });
    await settle();
    const slider = document.getElementById("card-size") as HTMLInputElement;
    slider.value = "80";
    slider.dispatchEvent(new Event("input"));
    await settle();
    expect(local.data.cardSize).toBe(80);
    expect(document.getElementById("card-size-value")!.textContent).toBe("80%");
    local.data.cardSize = 110;
    listeners[0]!({ cardSize: { newValue: 110 } }, "local");
    await settle();
    expect(slider.value).toBe("110");
    expect(document.getElementById("card-size-value")!.textContent).toBe("110%");
    expect(listeners).toHaveLength(1);
  });

  it("keeps the dial still until the stored size is read", async () => {
    const local = memoryStorage({ cardSize: 120 });
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const slow = { ...local, get: async (k: string | string[] | null) => (await gate, local.get(k)), set: local.set };
    initPopup({ doc: document, local: slow, onChanged: listenersOf().onChanged, version: "0.1.0" });
    const slider = document.getElementById("card-size") as HTMLInputElement;
    expect(slider.disabled).toBe(true);
    slider.value = "70";
    slider.dispatchEvent(new Event("input"));
    await settle();
    expect(local.data.cardSize).toBe(120);
    release();
    await settle();
    await settle();
    expect(slider.disabled).toBe(false);
    expect(slider.value).toBe("120");
  });

  it("shows the card details switch, on by default, and turns it off and on", async () => {
    const local = memoryStorage();
    initPopup({ doc: document, local, onChanged: listenersOf().onChanged, version: "0.1.0" });
    const toggle = document.getElementById("details") as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    await settle();
    expect(toggle.disabled).toBe(false);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    toggle.click();
    await settle();
    expect(local.data.details).toBe(false);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    // The main switch is apart from it.
    expect(local.data.enabled).toBeUndefined();
    toggle.click();
    await settle();
    expect(local.data.details).toBe(true);
  });

  it("shows the details switch off when it was switched off, and follows a change made elsewhere", async () => {
    const local = memoryStorage({ details: false });
    const { listeners, onChanged } = listenersOf();
    initPopup({ doc: document, local, onChanged, version: "0.1.0" });
    await settle();
    const toggle = document.getElementById("details")!;
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    local.data.details = true;
    listeners[0]!({ details: { newValue: true } }, "local");
    await settle();
    expect(toggle.getAttribute("aria-checked")).toBe("true");
  });

  it("grays out the details switch and the size dial while card hovers are off, keeping their stored choices", async () => {
    const local = memoryStorage({ cardSize: 120 });
    initPopup({ doc: document, local, onChanged: listenersOf().onChanged, version: "0.1.0" });
    await settle();
    await settle();
    const master = document.getElementById("enabled")!;
    const details = document.getElementById("details") as HTMLButtonElement;
    const slider = document.getElementById("card-size") as HTMLInputElement;
    const panel = document.querySelector(".panel")!;
    expect([details.getAttribute("aria-checked"), details.disabled, slider.disabled, panel.hasAttribute("data-hovers-off")]).toEqual(["true", false, false, false]);
    master.click();
    await settle();
    expect([details.getAttribute("aria-checked"), details.disabled, slider.disabled, panel.hasAttribute("data-hovers-off")]).toEqual(["false", true, true, true]);
    expect(slider.value).toBe("120");
    // A press that gets through anyway changes nothing.
    details.disabled = false;
    details.click();
    slider.disabled = false;
    slider.value = "70";
    slider.dispatchEvent(new Event("input"));
    await settle();
    expect(local.data.details).toBeUndefined();
    expect(local.data.cardSize).toBe(120);
    master.click();
    await settle();
    expect([details.getAttribute("aria-checked"), details.disabled, slider.disabled, panel.hasAttribute("data-hovers-off")]).toEqual(["true", false, false, false]);
  });

  it("opens grayed out when card hovers are off, with the details switch drawn off from the start", async () => {
    const local = memoryStorage({ enabled: false, details: true });
    const details = document.getElementById("details") as HTMLButtonElement;
    const seen: Array<string | null> = [];
    new MutationObserver(() => seen.push(details.getAttribute("aria-checked"))).observe(details, { attributes: true, attributeFilter: ["aria-checked"] });
    initPopup({ doc: document, local, onChanged: listenersOf().onChanged, version: "0.1.0" });
    await settle();
    await settle();
    expect(seen).not.toContain("true");
    expect([details.getAttribute("aria-checked"), details.disabled, (document.getElementById("card-size") as HTMLInputElement).disabled]).toEqual(["false", true, true]);
  });

  it("follows the master switch changed elsewhere, and a details change made elsewhere while it is off", async () => {
    const local = memoryStorage();
    const { listeners, onChanged } = listenersOf();
    initPopup({ doc: document, local, onChanged, version: "0.1.0" });
    await settle();
    const details = document.getElementById("details") as HTMLButtonElement;
    await local.set({ enabled: false });
    listeners.forEach((l) => l({ enabled: { newValue: false } }, "local"));
    await settle();
    expect([details.getAttribute("aria-checked"), details.disabled]).toEqual(["false", true]);
    await local.set({ details: false });
    listeners.forEach((l) => l({ details: { newValue: false } }, "local"));
    await settle();
    await local.set({ enabled: true });
    listeners.forEach((l) => l({ enabled: { newValue: true } }, "local"));
    await settle();
    expect([details.getAttribute("aria-checked"), details.disabled]).toEqual(["false", false]);
  });

  describe("Keep the card I'm pointing at (owner, 2026-11-12)", () => {
    const keep = () => document.getElementById("keep-card") as HTMLButtonElement;

    it("is on by default, and turns off and on, stored apart from the other switches", async () => {
      const local = memoryStorage();
      initPopup({ doc: document, local, onChanged: listenersOf().onChanged, version: "0.1.0" });
      expect(keep().disabled).toBe(true);
      await settle();
      expect([keep().getAttribute("aria-checked"), keep().disabled]).toEqual(["true", false]);
      keep().click();
      await settle();
      expect(local.data.keepCard).toBe(false);
      expect(keep().getAttribute("aria-checked")).toBe("false");
      expect([local.data.enabled, local.data.details]).toEqual([undefined, undefined]);
      keep().click();
      await settle();
      expect(local.data.keepCard).toBe(true);
    });

    it("shows off when stored off, and follows a change made elsewhere", async () => {
      const local = memoryStorage({ keepCard: false });
      const { listeners, onChanged } = listenersOf();
      initPopup({ doc: document, local, onChanged, version: "0.1.0" });
      await settle();
      expect(keep().getAttribute("aria-checked")).toBe("false");
      local.data.keepCard = true;
      listeners[0]!({ keepCard: { newValue: true } }, "local");
      await settle();
      expect(keep().getAttribute("aria-checked")).toBe("true");
    });

    it("is grayed out and still while card hovers are off, keeping its stored choice", async () => {
      const local = memoryStorage({ keepCard: false });
      initPopup({ doc: document, local, onChanged: listenersOf().onChanged, version: "0.1.0" });
      await settle();
      await settle();
      document.getElementById("enabled")!.click();
      await settle();
      expect([keep().getAttribute("aria-checked"), keep().disabled]).toEqual(["false", true]);
      keep().disabled = false;
      keep().click();
      await settle();
      expect(local.data.keepCard).toBe(false);
      document.getElementById("enabled")!.click();
      await settle();
      expect([keep().getAttribute("aria-checked"), keep().disabled]).toEqual(["false", false]);
    });

    it("is in the popup page with its help line", () => {
      const html = readFileSync(resolve(process.cwd(), "static/popup.html"), "utf-8");
      expect(html).toContain(`<span id="keep-card-label" class="label">Keep the card I'm pointing at</span>`);
      expect(html).toContain(`<p id="keep-card-hint" class="hint needs-hovers">A card laid on top won't replace it until you move.</p>`);
    });
  });

  describe("card language", () => {
    const menu = () => document.getElementById("card-language") as HTMLSelectElement;
    const entries = () => [...menu().options].map((o) => [o.value, o.textContent]);
    const open = async (local = memoryStorage(), languages: string[] = ["en-US"]) => {
      const { listeners, onChanged } = listenersOf();
      initPopup({ doc: document, local, onChanged, version: "0.1.0", languages: () => languages });
      await settle();
      await settle();
      return { local, listeners };
    };

    it("names each language in its own language", () => {
      expect(["en", "fr", "de", "it", "es", "pt", "ja"].map(languageName)).toEqual(["English", "Français", "Deutsch", "Italiano", "Español", "Português", "日本語"]);
      expect(languageName("zz")).toBe("ZZ");
      expect(languageOptions(["fr", "de"], "fr").map((o) => o.label)).toEqual(["Automatic (Français)", "English", "Deutsch", "Français"]);
    });

    it("lists Automatic, English and the languages the settings offer, Automatic by default", async () => {
      await open(memoryStorage(), ["fr-FR"]);
      expect(entries()).toEqual([
        ["auto", "Automatic (Français)"],
        ["en", "English"],
        ["de", "Deutsch"],
        ["es", "Español"],
        ["fr", "Français"],
        ["it", "Italiano"],
        ["pt", "Português"],
        ["ko", "한국어"],
        ["ja", "日本語"],
      ]);
      expect(menu().value).toBe("auto");
      expect(menu().disabled).toBe(false);
      expect(menu().hasAttribute("aria-busy")).toBe(false);
    });

    it("stores a choice, and follows one made elsewhere", async () => {
      const { local, listeners } = await open();
      menu().value = "de";
      menu().dispatchEvent(new Event("change"));
      await settle();
      expect(local.data.cardLanguage).toBe("de");
      await local.set({ cardLanguage: "it" });
      listeners.forEach((l) => l({ cardLanguage: { newValue: "it" } }, "local"));
      await settle();
      await settle();
      expect(menu().value).toBe("it");
    });

    it("shows a stored language the settings no longer offer as Automatic, and keeps it", async () => {
      const raw = { schemaVersion: 1, updatedAt: "2026-11-09T00:00:00Z", namesOnly: false, primary: null, fallbacks: [], details: { path: "data/details-01234567.json", sha256: "a".repeat(64) }, detailsFr: { path: "data/details-fr-89abcdef.json", sha256: "b".repeat(64) } };
      const local = memoryStorage({ cardLanguage: "de", [LAST_GOOD_KEY]: { raw, fetchedAt: 1 } });
      await open(local);
      expect(entries().map(([v]) => v)).toEqual(["auto", "en", "fr"]);
      expect(menu().value).toBe("auto");
      expect(local.data.cardLanguage).toBe("de");
    });

    it("lists English alone when the settings name no English details file", async () => {
      const raw = { schemaVersion: 1, updatedAt: "2026-11-09T00:00:00Z", namesOnly: false, primary: null, fallbacks: [], detailsFr: { path: "data/details-fr-89abcdef.json", sha256: "b".repeat(64) } };
      await open(memoryStorage({ [LAST_GOOD_KEY]: { raw, fetchedAt: 1 } }), ["fr-FR"]);
      expect(entries()).toEqual([["auto", "Automatic (English)"], ["en", "English"]]);
    });

    it("is grayed out while card hovers or card details are off, keeping the stored choice", async () => {
      const { local } = await open(memoryStorage({ cardLanguage: "fr" }));
      const picker = document.querySelector(".picker")!;
      const state = () => [menu().disabled, picker.hasAttribute("data-inactive"), menu().value];
      expect(state()).toEqual([false, false, "fr"]);
      document.getElementById("details")!.click();
      await settle();
      expect(state()).toEqual([true, true, "fr"]);
      // A change that gets through anyway is not stored.
      menu().disabled = false;
      menu().value = "de";
      menu().dispatchEvent(new Event("change"));
      await settle();
      expect(local.data.cardLanguage).toBe("fr");
      document.getElementById("details")!.click();
      await settle();
      expect(state()[0]).toBe(false);
      document.getElementById("enabled")!.click();
      await settle();
      expect(state().slice(0, 2)).toEqual([true, true]);
    });

    it("opens grayed out when card hovers are off", async () => {
      await open(memoryStorage({ enabled: false }));
      expect(menu().disabled).toBe(true);
    });
  });

  it("names the extension as the config does", () => {
    initPopup({ doc: document, local: memoryStorage(), onChanged: listenersOf().onChanged, version: "0.1.0" });
    expect(document.getElementById("name")!.textContent).toBe(CONFIG.name);
    expect(document.title).toBe(CONFIG.name);
  });

  it.runIf(UPDATE_URL_PREFIX !== null)("shows the new-version line only when the settings name a newer version", async () => {
    initPopup({ doc: document, local: memoryStorage(), onChanged: listenersOf().onChanged, version: "0.1.0" });
    await settle();
    expect(document.getElementById("update")!.hidden).toBe(true);
    document.body.innerHTML = HTML;
    const config = {
      schemaVersion: 1, updatedAt: "2026-10-16T00:00:00Z", namesOnly: false, primary: null, fallbacks: [], cardLink: null,
      update: { latest: "0.2.0", url: `${UPDATE_URL_PREFIX}/tag/v0.2.0` },
    };
    const local = memoryStorage({ "settings.lastGood": { raw: config, fetchedAt: 1 } });
    initPopup({ doc: document, local, onChanged: listenersOf().onChanged, version: "0.1.0" });
    await settle();
    expect(document.getElementById("update")!.hidden).toBe(false);
    expect(document.getElementById("update-link")!.textContent).toBe("New version available (0.2.0)");
    document.getElementById("update-dismiss")!.click();
    await settle();
    expect(document.getElementById("update")!.hidden).toBe(true);
  });

  it.runIf(UPDATE_URL_PREFIX !== null)("never shows the new-version line in the Firefox build", async () => {
    const config = {
      schemaVersion: 1, updatedAt: "2026-10-16T00:00:00Z", namesOnly: false, primary: null, fallbacks: [], cardLink: null,
      update: { latest: "0.2.0", url: `${UPDATE_URL_PREFIX}/tag/v0.2.0` },
    };
    const local = memoryStorage({ "settings.lastGood": { raw: config, fetchedAt: 1 } });
    initPopup({ doc: document, local, onChanged: listenersOf().onChanged, version: "0.1.0", updateNotices: false });
    await settle();
    expect(document.getElementById("update")!.hidden).toBe(true);
  });

  it("links the project page and the toolkit it is built on", () => {
    initPopup({ doc: document, local: memoryStorage(), onChanged: listenersOf().onChanged, version: "0.1.0" });
    expect((document.getElementById("project") as HTMLAnchorElement).href).toBe(new URL(PROJECT_URL).href);
    expect((document.getElementById("runtime") as HTMLAnchorElement).href).toBe(new URL(RUNTIME_URL).href);
  });
});
