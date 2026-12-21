import { StrategyVisual, AutomationVisual, TrainingVisual } from "@/components/site/service-visuals";

export const services = [
  {
    step: "01 / Understand it",
    title: "AI Strategy & Advisory",
    body: "We’ll map how your team works and pick one place to test AI. You’ll leave with a plan and a way to measure whether it helps.",
    example: "Compare the time it takes to write a proposal with and without AI.",
    action: "Explore strategy",
    id: "strategy",
    scope: "We review the tools you already pay for, compare repetitive tasks, and choose a pilot with a clear measure of success.",
    deliverable: "A ranked list of opportunities, a pilot plan, and a baseline for measuring time saved.",
    Visual: StrategyVisual,
  },
  {
    step: "02 / Build it",
    title: "AI Integration & Automation",
    body: "I connect your phone, calendar, and CRM so routine tasks happen automatically and your team knows when to step in.",
    example: "Turn a missed call into a callback task with the caller’s details already filled in.",
    action: "Explore automation",
    id: "automation",
    scope: "I connect your phone, CRM, and calendar. We test what happens when information is missing or a customer needs a person.",
    deliverable: "A tested workflow with clear rules for when your team takes over.",
    Visual: AutomationVisual,
  },
  {
    step: "03 / Own it",
    title: "AI Training & Enablement",
    body: "Your team practices on everyday tasks and learns how to check AI’s work. We turn those steps into a guide everyone can use.",
    example: "Practice reviewing an AI-drafted customer reply for accuracy and tone.",
    action: "Explore training",
    id: "training",
    scope: "We practice with examples from your business, check AI responses for accuracy and tone, and decide what needs approval.",
    deliverable: "A team workshop, reusable prompts, and a review checklist for everyday work.",
    Visual: TrainingVisual,
  },
];
