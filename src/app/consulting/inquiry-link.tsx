"use client";

import { ArrowDown } from "lucide-react";

export function InquiryLink({ service, label }: { service: string; label: string }) {
  return (
    <a
      className="service-link"
      href="#consulting-form"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const field = document.getElementById("consulting-topic");
        if (field instanceof HTMLSelectElement) field.value = service;
      }}
    >
      Ask about {label}
      <ArrowDown size={17} aria-hidden="true" />
    </a>
  );
}
