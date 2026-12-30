import { Capabilities } from "@/components/Capabilities";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/HeroSection";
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
          <Capabilities />
          <WorkShowcase3D />
          <SprintProcess />
          <QuoteBuilder />
          <FaqSection />
        </div>
      </main>
      <Footer />
    </>
  );
}
