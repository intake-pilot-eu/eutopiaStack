import { CapabilitiesSection } from "@/components/CapabilitiesSection";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { GuidedTourController } from "@/components/GuidedTourController";
import { HeroSection } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { QuoteBuilder } from "@/components/QuoteBuilder";
import { ScrollHud } from "@/components/ScrollHud";
import { SprintProcess } from "@/components/SprintProcess";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="content" tabIndex={-1} className="outline-none">
        <HeroSection />
        <CapabilitiesSection />
        <SprintProcess />
        <div className="page-content relative z-20 overflow-x-clip pt-4">
          <QuoteBuilder />
          <FaqSection />
        </div>
      </main>
      <Footer />
      <ScrollHud />
      <GuidedTourController />
    </>
  );
}
