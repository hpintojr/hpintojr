/** Hamilton Pinto Pipeline (location w6CA5fq4MHC59AXR3rQD, never Mercury CRM) */
export const PIPELINE_ID = process.env.HP_PIPELINE_ID ?? "kd7gn52hb530dc9hhcmp4kzq6h8m109s";
export const STAGE = {
  newLead: process.env.HP_PIPELINE_NEW_LEAD_STAGE_ID ?? "k17n3gmc1fzn3cc7614mq5xcb18m02bt",
  qualified: "k17vtv4pkf76z70nfhcsydwhz18m1x4j",
  booked: "k17vv71e3rkcp849w3243cj8q58m0kr8",
  completed: "k17ke69778f6ethv8wr90wyhks8m0f0x",
} as const;

type Deal = { id: string; stageId: string };

/**
 * What to do with a contact's open deals. Deals only ever move forward, one step of the funnel:
 *  - lead:      keep any open deal, otherwise create one in New Lead
 *  - booked:    New Lead or Qualified moves to Discovery Call Booked; a later deal stays; none creates one
 *  - completed: Discovery Call Booked moves to Discovery Call Completed; anything else stays
 */
export function plan(event: "lead" | "booked" | "completed", open: Deal[]): { move?: { id: string; stageId: string }; create?: string } {
  if (event === "completed") {
    const d = open.find((x) => x.stageId === STAGE.booked);
    return d ? { move: { id: d.id, stageId: STAGE.completed } } : {};
  }
  if (!open.length) return { create: event === "lead" ? STAGE.newLead : STAGE.booked };
  if (event === "lead") return {};
  if (open.some((x) => x.stageId !== STAGE.newLead && x.stageId !== STAGE.qualified)) return {};
  const d = open.find((x) => x.stageId === STAGE.qualified) ?? open[0];
  return { move: { id: d.id, stageId: STAGE.booked } };
}

export type OutcomeAppointment = { id: string; status: string; startTime: string };

/** Sessions before this moment were handled by hand. The site never touches them. */
export const OUTCOMES_FROM = Date.parse("2026-12-24T08:00:00Z");

export const outcomeMarker = (id: string, status: string) => `[hp-outcome:${id}:${status}]`;

/** True when a no-show or completed session still has to be recorded */
export function outcomeDue(a: OutcomeAppointment, notesText: string, now = Date.now()) {
  if (a.status !== "no_show" && a.status !== "completed") return false;
  const start = new Date(a.startTime).getTime();
  if (!(start >= OUTCOMES_FROM) || start > now) return false;
  return !notesText.includes(outcomeMarker(a.id, a.status));
}
