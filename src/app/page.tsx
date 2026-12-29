import { Capabilities } from "@/components/Capabilities";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { HeroKinetic } from "@/components/HeroKinetic";
import { IndustryPicker } from "@/components/IndustryPicker";
import { LiveRoom } from "@/components/LiveRoom";
import { Navbar } from "@/components/Navbar";
import { QuoteBuilder } from "@/components/QuoteBuilder";
import { SprintProcess } from "@/components/SprintProcess";
import { Statement } from "@/components/Statement";
import { WorkShowcase } from "@/components/WorkShowcase";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="content">
        <HeroKinetic />
        <Statement />
        <IndustryPicker />
        <WorkShowcase />
        <LiveRoom />
        <Capabilities />
        <QuoteBuilder />
        <SprintProcess />
        <FaqSection />
      </main>
      <Footer />
    </>
  );
}
