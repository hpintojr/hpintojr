/**
 * Saves a business card sign-up to the Hamilton Pinto CRM sub-account (never Mercury CRM):
 * contact (merged by email) with the hamilton-card tag, a note, an open deal in New Lead when there
 * is none yet, and an email to Hamilton. The person who signed up is not emailed or texted.
 */
import * as crm from "@/lib/booking/crm-api";
import { alertHost } from "@/lib/host-alert";
import type { CardLead } from "./card";
import { syncDeal } from "./deals";

const SOURCE = "hamiltonpinto.com/card";
const TAGS = ["hamilton-card", "hamiltonpinto.com"];

export async function saveCardLead(l: CardLead) {
  const name = `${l.firstName} ${l.lastName}`;
  const contact = await crm.createContact({ firstName: l.firstName, lastName: l.lastName, email: l.email, phone: l.phone, source: SOURCE, tags: TAGS });
  await crm.addContactTags(contact.id, TAGS).catch((e) => console.warn("[card] tags:", String(e)));
  await crm
    .addContactNote(contact.id, [`Business card sign-up (${SOURCE})`, `Phone: ${l.phone}`, l.address && `Address: ${l.address}`].filter(Boolean).join("\n"))
    .catch((e) => console.warn("[card] note:", String(e)));
  const deal = await syncDeal("lead", { contactId: contact.id, name: `${name}: Business card`, source: SOURCE });
  const alerted = await alertHost({
    subject: `New business card lead: ${name}`,
    lines: [
      ["Name", name],
      ["Email", l.email],
      ["Phone", l.phone],
      ["Address", l.address],
      ["Deal", { created: "Created in New Lead", kept: "Already has an open deal", moved: "Moved", failed: "Not created, please check the CRM" }[deal]],
    ],
    footer: "Saved to your Hamilton Pinto CRM account. They have not been emailed.",
  });
  return { contactId: contact.id, deal, alerted };
}
