import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/site/ui";
import ManageBooking from "@/components/booking/ManageBooking";

export const metadata: Metadata = {
  title: "Manage your booking - Hamilton Pinto Jr.",
  robots: { index: false, follow: false },
};

export default function ManageBookingPage() {
  return (
    <Container className="max-w-2xl py-14 sm:py-20">
      <Suspense fallback={<p className="text-center text-sm text-muted-foreground">Loading your booking…</p>}>
        <ManageBooking />
      </Suspense>
    </Container>
  );
}
