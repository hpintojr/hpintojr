import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { Container, Eyebrow } from "@/components/site/ui";
import { MIN_REVIEWS_TO_SHOW, reviews } from "@/content/reviews";

const description =
  "Reviews from people who joined Hamilton Pinto Jr.'s Monday Strategy Sessions or had a 1:1 strategy session with him.";

export const metadata: Metadata = {
  title: "Reviews",
  description,
  alternates: { canonical: `${site.url}/reviews` },
};

/** REVIEWS_PUBLIC=false hides the page (404, so it drops out of search); read at build time, so redeploy after changing it. It also stays hidden below the minimum count. */
const isPublic = () => process.env.REVIEWS_PUBLIC !== "false" && reviews.length >= MIN_REVIEWS_TO_SHOW;

const month = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export default function ReviewsPage() {
  if (!isPublic()) notFound();
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  return (
    <Container className="py-14 sm:py-20">
      <Eyebrow>Reviews</Eyebrow>
      <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">What people say</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        {avg.toFixed(1)} out of 5, the average of all {reviews.length} published reviews. Every review someone allowed us to share is here, whatever the rating.
      </p>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {reviews.map((r) => (
          <figure key={r.id} className="rounded-xl border border-border bg-white p-6 site-panel">
            <p className="text-brand" aria-label={`${r.rating} out of 5`}>
              {"★".repeat(r.rating)}
              <span className="text-muted-foreground/40">{"★".repeat(5 - r.rating)}</span>
            </p>
            {/* Review text is rendered as plain text (React escapes it), never as HTML */}
            <blockquote className="mt-3 whitespace-pre-line leading-relaxed">{r.quote}</blockquote>
            <figcaption className="mt-4 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{r.displayName}</span>
              {r.permission === "name-and-role" && r.role ? `, ${r.role}` : ""} · {r.sessionType} · {month(r.month)}
              {r.edited ? " · lightly edited for typos" : ""}
              {r.caseStudy && (
                <>
                  {" · "}
                  <a href={`/case-studies/${r.caseStudy}`} className="font-semibold text-brand underline underline-offset-4">Read the story</a>
                </>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-10 max-w-3xl text-xs leading-relaxed text-muted-foreground">
        Reviews come from members of the MasterClass Executive Fall 2026 Cohort 2 who joined Hamilton&apos;s free, member-hosted Monday Strategy Sessions, and from 1:1 strategy session clients. Nobody was paid or given anything for a review. Results vary and depend on each person&apos;s business and effort. The sessions are not affiliated with or endorsed by MasterClass or Chicago Booth.
      </p>
    </Container>
  );
}
