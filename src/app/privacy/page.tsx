import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PageMeta } from "@/components/PageMeta";
import { PrivacyPolicy } from "@/components/PrivacyPolicy";
import { policies } from "@/lib/privacy";
import { PRIVACY_READY } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `${policies.en.title} | Eutopia Stack`,
  description: policies.en.intro,
  alternates: { canonical: "/privacy" },
  robots: { index: PRIVACY_READY },
};

export default function PrivacyPage() {
  return (
    <>
      <PageMeta page="privacy" />
      <Navbar base="/" />
      <main id="content">
        <PrivacyPolicy />
      </main>
      <Footer />
    </>
  );
}
