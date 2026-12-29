import { Capabilities } from "@/components/Capabilities";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { HeroKinetic } from "@/components/HeroKinetic";
import { Navbar } from "@/components/Navbar";
import { PageMeta } from "@/components/PageMeta";
import { QuoteBuilder } from "@/components/QuoteBuilder";
import { SprintProcess } from "@/components/SprintProcess";
import { Statement } from "@/components/Statement";
import { WorkShowcase } from "@/components/WorkShowcase";

export default function Home() {
  return (
    <>
      <PageMeta page="home" />
      <Navbar />
      <main id="content">
        <HeroKinetic />
        <Statement />
        <WorkShowcase />
        <Capabilities />
        <QuoteBuilder />
        <SprintProcess />
        <FaqSection />
      </main>
      <Footer />
    </>
  );
}
