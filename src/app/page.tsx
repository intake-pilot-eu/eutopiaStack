import { Capabilities } from "@/components/Capabilities";
import { FaqSection } from "@/components/FaqSection";
import { Finale } from "@/components/Finale";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/HeroSection";
import { IndustryPicker } from "@/components/IndustryPicker";
import { LiveRoom } from "@/components/LiveRoom";
import { HeroDetails } from "@/components/Metrics";
import { Navbar } from "@/components/Navbar";
import { QuoteBuilder } from "@/components/QuoteBuilder";
import { SprintProcess } from "@/components/SprintProcess";
import { WorkShowcase3D } from "@/components/WorkShowcase3D";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="content">
        <HeroSection />
        <div className="relative z-10 overflow-x-clip">
          <HeroDetails />
          <WorkShowcase3D />
          <IndustryPicker />
          <LiveRoom />
          <Capabilities />
          <QuoteBuilder />
          <SprintProcess />
          <FaqSection />
          <Finale />
        </div>
      </main>
      <div className="relative z-10 overflow-x-clip">
        <Footer />
      </div>
    </>
  );
}
