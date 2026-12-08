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
