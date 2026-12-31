/**
 * Storyboards for the vertical videos. Times are in seconds.
 * Targets are a button's visible text, an `aria:` label prefix, or a `css:` selector.
 * `look` moves the camera until the target sits just under the headline.
 */
export type Step =
  | { at: number; say: string }
  | { at: number; tap: string; zoom?: number }
  | { at: number; look: string; zoom?: number }
  | { at: number; slide: string; to: number; over: number };

export type Script = { name: string; tag: string; bg: string; floor?: string; light?: boolean; length: number; steps: Step[] };

const C = "Concept project";

export const SCRIPTS: Record<string, Script> = {
  waitlist: {
    name: "Clinics and salons", tag: "Working demo", bg: "#ffffff", light: true, length: 11,
    steps: [
      { at: 0, say: "A patient cancels. Watch the empty slot." },
      { at: 0, look: "css:h3" },
      { at: 1.7, tap: "aria:Cancel the 10:30" },
      { at: 3.1, say: "Next in line gets a message." },
      { at: 3.1, look: "css:.rounded-xl" },
      { at: 6, tap: "Take it" },
      { at: 7.4, say: "Slot full again. No phone calls." },
      { at: 7.4, look: "css:h3", zoom: 1.04 },
    ],
  },
  topola: {
    name: "Topola 9", tag: C, bg: "#cfe3ee", length: 11,
    steps: [
      { at: 0, say: "Tap the building, pick your home." },
      { at: 0, look: "top" },
      { at: 1.3, tap: "aria:Apartment 302" },
      { at: 2.3, tap: "aria:Apartment 203" },
      { at: 3.3, tap: "aria:Apartment 401" },
      { at: 4.5, say: "Floor, rooms and size update at once." },
      { at: 4.5, look: "css:.text-3xl" },
      { at: 7.2, say: "Like it? Ask in one tap." },
      { at: 7.2, look: "css:dl", zoom: 1.05 },
      { at: 8.6, tap: "Ask about this home" },
    ],
  },
  szczaw: {
    name: "Szczaw & Miód", tag: C, bg: "#26351f", length: 10.5,
    steps: [
      { at: 0, say: "Choose your table, not just the time." },
      { at: 0, look: "css:p.text-sm" },
      { at: 1.3, tap: "aria:Table 1" },
      { at: 2.7, say: "Six guests? Small tables step aside." },
      { at: 2.7, look: "css:p.text-sm", zoom: 1.05 },
      { at: 3.8, tap: "6" },
      { at: 5.6, tap: "aria:Table 3" },
      { at: 6.8, say: "Dinner for\u00a0six, reserved." },
      { at: 6.8, look: "css:p.text-sm" },
      { at: 7.9, tap: "Reserve for 19:00" },
    ],
  },
  dachowatt: {
    name: "Dachowatt", tag: C, bg: "#ffd23f", floor: "#14283c", length: 11.5,
    steps: [
      { at: 0, say: "How many solar panels fit your roof?" },
      { at: 0, look: "css:label" },
      { at: 1.3, slide: "css:input", to: 24, over: 1 },
      { at: 2.9, say: "Drag one slider and watch it fill." },
      { at: 3.6, slide: "css:input", to: 108, over: 2.8 },
      { at: 7, say: "A rough answer before the first call." },
      { at: 7, look: "css:label", zoom: 1.05 },
      { at: 8.4, slide: "css:input", to: 72, over: 1.2 },
    ],
  },
  kargoria: {
    name: "Kargoria", tag: C, bg: "#e4e8ec", length: 11,
    steps: [
      { at: 0, say: "“Where is my load?” Just look." },
      { at: 0, look: "css:button" },
      { at: 1.5, tap: "KG-4468" },
      { at: 2.7, say: "Every load, stage by stage." },
      { at: 2.7, look: "css:svg", zoom: 1.03 },
      { at: 4.2, tap: "Next stage" },
      { at: 6.2, tap: "Next stage" },
      { at: 7.4, say: "Delivered. Nobody called the dispatcher." },
    ],
  },
  lekcjo: {
    name: "Lekcjo", tag: C, bg: "#ff8a73", length: 12.5,
    steps: [
      { at: 0, say: "Quick test: what is “el\u00a0puente”?" },
      { at: 0, look: "css:.h-3" },
      { at: 2.6, tap: "sea" },
      { at: 3.8, say: "Wrong? You know right away." },
      { at: 5.2, tap: "bridge" },
      { at: 6.4, say: "Then straight to the next word." },
      { at: 7.6, tap: "Next word" },
      { at: 9.4, tap: "sea" },
      { at: 10.3, say: "Two words done. One\u00a0to\u00a0go." },
    ],
  },
  veloce: {
    name: "Veloce Gear EU", tag: C, bg: "#f3f1ea", length: 12,
    steps: [
      { at: 0, say: "One jacket, three colours." },
      { at: 0, look: "css:svg", zoom: 0.78 },
      { at: 1.2, tap: "aria:Night black" },
      { at: 2.4, tap: "aria:Glacier blue" },
      { at: 3.6, tap: "aria:Signal orange" },
      { at: 4.8, say: "Pick a size." },
      { at: 4.8, look: "css:.text-2xl", zoom: 1.04 },
      { at: 6, tap: "L" },
      { at: 7, say: "Two taps from here to paid." },
      { at: 8, tap: "Add to cart" },
      { at: 9.4, tap: "Pay with BLIK" },
    ],
  },
  finops: {
    name: "FinOps Flow", tag: C, bg: "#101312", length: 12,
    steps: [
      { at: 0, say: "The whole cash flow on one phone screen." },
      { at: 0, look: "top" },
      { at: 1.4, tap: "aria:Feb" },
      { at: 2.4, tap: "aria:Apr" },
      { at: 3.6, say: "Who still owes us money?" },
      { at: 4.6, tap: "Invoices" },
      { at: 6.8, say: "Approve spending between meetings." },
      { at: 7.2, tap: "Approvals" },
      { at: 8.6, tap: "Approve" },
      { at: 9.7, tap: "Approve" },
    ],
  },
  klinika: {
    name: "Klinika Wilanów", tag: C, bg: "#e9f0ea", length: 11.5,
    steps: [
      { at: 0, say: "Book a doctor without calling." },
      { at: 0, look: "top" },
      { at: 1.3, tap: "PL" },
      { at: 2.7, say: "In Polish or in English." },
      { at: 3.2, tap: "EN" },
      { at: 4.6, say: "Pick a specialist and a time." },
      { at: 4.6, look: "css:.rounded-2xl", zoom: 1.03 },
      { at: 5.7, tap: "Orthopaedics" },
      { at: 6.9, tap: "11:45" },
      { at: 8, say: "Booked in seconds." },
      { at: 8.8, tap: "Book the visit" },
    ],
  },
};
