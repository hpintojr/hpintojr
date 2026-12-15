import { Calendar, Check, ChevronDown, Clock, Globe } from "lucide-react";

const icons = { calendar: Calendar, check: Check, chevron: ChevronDown, clock: Clock, globe: Globe } as const;

export default function Icon({ name, className }: { name: keyof typeof icons; className?: string }) {
  const C = icons[name];
  return <C className={className} aria-hidden="true" />;
}
