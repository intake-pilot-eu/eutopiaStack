import type { Metadata } from "next";
import { topolaCopy } from "@/topola/copy";
import { TopolaWalk } from "@/topola/TopolaWalk";

const { title, description } = topolaCopy.en;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/topola-9" },
  openGraph: { title, description, url: "/topola-9", images: ["/topola/stop-0.webp"] },
  twitter: { card: "summary_large_image", title, description, images: ["/topola/stop-0.webp"] },
};

export default function TopolaPage() {
  return <TopolaWalk />;
}
