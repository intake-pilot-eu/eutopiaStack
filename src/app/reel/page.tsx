import type { Metadata } from "next";
import { Reel } from "./Reel";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <Reel />;
}
