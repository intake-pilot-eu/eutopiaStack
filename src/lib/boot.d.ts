import type { Lang } from "./translations";

declare global {
  interface Window {
    /** Theme and language picked by the inline script in app/layout.tsx. */
    __boot?: { theme: "dark" | "light"; lang: Lang };
  }
}
