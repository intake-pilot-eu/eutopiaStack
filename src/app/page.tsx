import { Capabilities } from "@/components/Capabilities";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { Finale } from "@/components/Finale";
import { IndustryPicker } from "@/components/IndustryPicker";
import { Journey } from "@/components/Journey";
import { LiveRoom } from "@/components/LiveRoom";
import { Metrics } from "@/components/Metrics";
import { Navbar } from "@/components/Navbar";
import { QuoteBuilder } from "@/components/QuoteBuilder";
import { SprintProcess } from "@/components/SprintProcess";
import { WorkShowcase } from "@/components/WorkShowcase";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="content">
        <Journey />
        <div className="relative z-10 overflow-x-clip">
          <Metrics />
          <IndustryPicker />
          <WorkShowcase />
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
