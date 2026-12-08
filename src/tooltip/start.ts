// SPDX-License-Identifier: Apache-2.0
// What the tooltip frame reads before it says it is ready (tooltip.ts). Neither read may keep the
// frame from starting. A card table that cannot be read leaves the names to the compute frame's
// facts. Settings that cannot be read are null: the tooltip shows the card's name alone, with no
// picture and no details file, until a later read succeeds. Never the built-in settings, which
// could turn pictures back on that the stored settings (the live settings file) switched off.

import type { Settings } from "../settings/schema.js";

export interface StartDeps {
  /** The bundled card table (data/cards.json), or null. */
  cards(): Promise<unknown>;
  /** The settings in effect, from storage. */
  settings(): Promise<{ settings: Settings }>;
}

export async function readStartInputs(deps: StartDeps): Promise<{ cards: unknown; settings: Settings | null }> {
  const [cards, settings] = await Promise.all([
    deps.cards().catch(() => null),
    deps.settings().then(
      (read) => read.settings,
      () => null,
    ),
  ]);
  return { cards, settings };
}

export interface SettingsFollower {
  /** The settings in effect, or null (names alone) while none could be read. */
  readonly now: Settings | null;
  /** Read the stored settings again (they changed). A read is applied only if no later read has
   *  been, so a slow older read never replaces a newer one. A read that fails changes nothing. */
  reread(): void;
  /** While there are no settings, read them again, unless a read is already under way. The
   *  tooltip calls it for each card it shows: the stored copy may not change for an hour or more
   *  (the background refreshes at most once an hour, and stores nothing when a fetch fails). */
  rereadIfMissing(): void;
}

/** Keeps the tooltip's settings current after the start: `apply` gets each read that is applied. */
export function followSettings(
  read: () => Promise<{ settings: Settings }>,
  apply: (settings: Settings) => void,
  start: Settings | null,
): SettingsFollower {
  let now = start;
  let latest = 0;
  let applied = 0;
  let pending = false;
  const reread = (): void => {
    const mine = ++latest;
    pending = true;
    read().then(
      (e) => {
        if (mine === latest) pending = false;
        if (mine < applied) return;
        applied = mine;
        now = e.settings;
        apply(e.settings);
      },
      () => {
        if (mine === latest) pending = false;
      },
    );
  };
  return {
    get now() {
      return now;
    },
    reread,
    rereadIfMissing: () => {
      if (now === null && !pending) reread();
    },
  };
}
