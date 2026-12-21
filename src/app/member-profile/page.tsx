import type { Metadata } from "next";
import { site } from "@/config/site";
import { Container, Eyebrow } from "@/components/site/ui";
import MemberProfileForm from "@/components/member-profile/MemberProfileForm";

const title = "Help me build these sessions around your work";
const description = "Tell Hamilton about your role, your company and where AI could help you most.";

export const metadata: Metadata = {
  title: "Member Profile",
  description,
  robots: { index: false, follow: false },
  openGraph: { type: "website", images: [site.ogImage], url: `${site.url}/member-profile`, siteName: site.name, title, description },
};

export default function MemberProfilePage() {
  return (
    <Container className="grid gap-8 py-10 sm:py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-14">
      <div>
        <Eyebrow>Member Profile</Eyebrow>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">{title}.</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground sm:mt-6">
          What would you like AI to help with? Tell me a little about your work so I can choose examples that fit the room.
        </p>
      </div>
      <MemberProfileForm />
    </Container>
  );
}
