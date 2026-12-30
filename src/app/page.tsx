import { Capabilities } from "@/components/Capabilities";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { GuidedTourController } from "@/components/GuidedTourController";
import { HeroSection } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { QuoteBuilder } from "@/components/QuoteBuilder";
import { SprintProcess } from "@/components/SprintProcess";
import { WorkScenes } from "@/components/WorkScenes";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="content" tabIndex={-1} className="outline-none">
        <HeroSection />
        <Capabilities />
        <WorkScenes />
        <SprintProcess />
        <div className="page-content relative z-20 overflow-x-clip">
          <QuoteBuilder />
          <FaqSection />
        </div>
      </main>
      <Footer />
      <GuidedTourController />
    </>
  );
}
