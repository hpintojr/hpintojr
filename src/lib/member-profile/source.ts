/**
 * Where a profile came from, read from the utm values on the /member-profile link. No imports, so the tests can load it.
 * Only the mediums below are kept, so a made-up link can't add tags or text to the CRM.
 */
const PAGE = "hamiltonpinto.com/member-profile";
const MEDIUMS = ["qr", "chat", "group"];

export function profileSource(utm: unknown): { source: string; tags: string[] } {
  const u = (utm && typeof utm === "object" ? utm : {}) as Record<string, unknown>;
  const medium = MEDIUMS.find((m) => m === u.medium);
  if (!medium) return { source: PAGE, tags: [] };
  const campaign = typeof u.campaign === "string" && /^[a-z0-9_-]{1,60}$/i.test(u.campaign) ? ` ${u.campaign}` : "";
  return { source: `${PAGE} (${medium}${campaign})`, tags: [`profile-via-${medium}`] };
}
