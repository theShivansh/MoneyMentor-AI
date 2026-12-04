/**
 * The story's chapters. Each is printed on the colour of a different note,
 * names the system doing the work, and tells the reader what comes next.
 */
export const CHAPTERS = [
  { id: "note", title: "Your note", system: "Nothing running yet", teaser: "Start with what lands in your account", wash: "#e8e5f1", note: "₹100 lavender" },
  { id: "inflow", title: "What comes in", system: "Income model", teaser: "Take-home pay, and the gross figure the tax office sees", wash: "#e2e3d6", note: "₹500 stone" },
  { id: "leaks", title: "Where it goes", system: "Budget engine (50/30/20)", teaser: "Every rupee that leaves, sorted into needs and wants", wash: "#efe5c0", note: "₹200 yellow" },
  { id: "cushion", title: "How long you'd last", system: "Runway calculator", teaser: "If salary stopped tomorrow, how many months you have", wash: "#e4e0f0", note: "₹100 lavender" },
  { id: "goals", title: "What you're saving for", system: "Goal funder, inflation at 5%", teaser: "Each goal, priced in future rupees and funded in order", wash: "#e2e8da", note: "₹20 green-yellow" },
  { id: "compound", title: "What time does", system: "Monte Carlo, 2,000 seeded runs", teaser: "Guess your 10-year corpus, then see the range", wash: "#d8e6ee", note: "₹50 blue" },
  { id: "tax", title: "What the state takes", system: "Tax engine, FY 2026-27", teaser: "New regime against old, with your deductions", wash: "#e8dcd1", note: "₹10 chocolate" },
  { id: "council", title: "The plan", system: "Agent council (Groq, or the rules engine without a key)", teaser: "Four agents read your numbers, a fifth writes the plan", wash: "#eedbe5", note: "₹2000 magenta" },
] as const;

export type ChapterId = (typeof CHAPTERS)[number]["id"];
