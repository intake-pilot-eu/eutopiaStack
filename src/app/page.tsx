import { Capabilities } from "@/components/Capabilities";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { GuidedTourController } from "@/components/GuidedTourController";
import { HeroSection } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { QuoteBuilder } from "@/components/QuoteBuilder";
import { SprintProcess } from "@/components/SprintProcess";
import { WorkShowcase3D } from "@/components/WorkShowcase3D";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="content" tabIndex={-1} className="outline-none">
        <HeroSection />
        <div className="page-content relative z-10 overflow-x-clip">
          <Capabilities />
          <WorkShowcase3D />
          <QuoteBuilder />
          <SprintProcess />
          <FaqSection />
        </div>
      </main>
      <Footer />
      <GuidedTourController />
    </>
  );
}
