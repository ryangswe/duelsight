// SPDX-License-Identifier: Apache-2.0
// What the tooltip frame reads before it says it is ready (tooltip.ts). Neither read may keep the
// frame from starting: a card table that cannot be read leaves the names to the compute frame's
// facts, and settings that cannot be read are the built-in ones until the next change in storage.

import type { Settings } from "../settings/schema.js";

export interface StartDeps {
  /** The bundled card table (data/cards.json), or null. */
  cards(): Promise<unknown>;
  /** The settings in effect, from storage. */
  settings(): Promise<{ settings: Settings }>;
  /** The built-in settings. */
  defaults(): Settings;
}

export async function readStartInputs(deps: StartDeps): Promise<{ cards: unknown; settings: Settings }> {
  const [cards, settings] = await Promise.all([
    deps.cards().catch(() => null),
    deps.settings().then(
      (read) => read.settings,
      () => deps.defaults(),
    ),
  ]);
  return { cards, settings };
}
