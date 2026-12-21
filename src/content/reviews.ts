/**
 * Published reviews for hamiltonpinto.com/reviews. Only add a review when:
 *  - it came through the person's personal survey link (fb_verified in the CRM alert says "Verified"), and
 *  - their permission answer allows sharing. displayName follows that answer exactly:
 *    "Yes, with my name and role" → full name + role, "Yes, first name only" → first name,
 *    "Yes, anonymously" → "Cohort member" or "1:1 client", with no role.
 * Approve on permission and identity only, never on whether the review is positive: every permitted
 * review goes up, low ratings included. Fix typos only; never change the meaning (tell the person if edited).
 * To remove one (withdrawn permission), delete its entry.
 */
export type Review = {
  id: string;
  displayName: string;
  role?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  quote: string;
  sessionType: "Monday group" | "1:1" | "Group and 1:1";
  /** YYYY-MM, when they answered */
  month: string;
  permission: "name-and-role" | "first-name" | "anonymous";
  edited?: boolean;
  /** Slug of a case study at /case-studies/<slug>, when there is one */
  caseStudy?: string;
};

export const reviews: Review[] = [];

/** The page stays hidden until this many reviews are published */
export const MIN_REVIEWS_TO_SHOW = 5;
