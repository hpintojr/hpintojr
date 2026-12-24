import * as crm from "@/lib/booking/crm-api";
import { PIPELINE_ID, plan } from "./stages";

export type DealResult = "created" | "moved" | "kept" | "failed";

/** Keeps the contact's deal in step with what just happened. Sets no value. Never throws. */
export async function syncDeal(event: "lead" | "booked" | "completed", o: { contactId: string; name: string; source: string }): Promise<DealResult> {
  const result = await run(event, o);
  console.log(`[pipeline] ${event} ${o.contactId}: ${result}`);
  return result;
}

async function run(event: "lead" | "booked" | "completed", o: { contactId: string; name: string; source: string }): Promise<DealResult> {
  try {
    const open = (await crm.listOpenOpportunities(o.contactId, PIPELINE_ID)).filter((d) => d.contactId === o.contactId && d.pipelineId === PIPELINE_ID);
    const p = plan(event, open);
    if (p.move) {
      await crm.moveOpportunity(p.move.id, p.move.stageId);
      return "moved";
    }
    if (p.create) {
      await crm.createOpportunity({ pipelineId: PIPELINE_ID, stageId: p.create, contactId: o.contactId, name: o.name, source: o.source });
      return "created";
    }
    return "kept";
  } catch (err) {
    console.error("[pipeline]", event, o.contactId, String(err));
    return "failed";
  }
}
