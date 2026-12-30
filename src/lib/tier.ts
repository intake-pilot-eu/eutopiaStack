import type { AddonId, TrackId } from "./pricing";

export type Tier = { track: TrackId; addons: AddonId[] };

const EVENT = "eutopia:tier";

/** Selects a package in the quote builder from anywhere on the page, and moves there. */
export function launchTier(tier: Tier) {
  window.dispatchEvent(new CustomEvent<Tier>(EVENT, { detail: tier }));
  document.getElementById("quote")?.scrollIntoView();
}

export function onTier(listener: (tier: Tier) => void) {
  const handler = (event: Event) => listener((event as CustomEvent<Tier>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
