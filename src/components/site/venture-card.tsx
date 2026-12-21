import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Venture } from "@/config/site";
import { Card, ExternalLink } from "@/components/site/ui";

export function VentureCard({ venture, number }: { venture: Venture; number: number }) {
  const { category, name, role, blurb, url, linkLabel } = venture;
  const external = !url.startsWith("/");
  return (
    <Card className="group service-card">
      <div className="relative aspect-video overflow-hidden border-b bg-muted">
        <Image
          src={venture.image}
          alt=""
          fill
          sizes="(min-width: 1152px) 348px, (min-width: 768px) 50vw, 100vw"
          className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
        />
      </div>
      <div className="service-content">
        <span className="service-number">{String(number).padStart(2, "0")} / {category}</span>
        <h3>{name}</h3>
        <p>{blurb}</p>
        <div className="service-detail">{role}</div>
        <Link
          href={url}
          className="service-link"
          target={external ? "_blank" : undefined}
          rel={external ? (venture.disclosure ? "sponsored noopener noreferrer" : "noopener noreferrer") : undefined}
        >
          {linkLabel ?? url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        {venture.instagram && (
          <ExternalLink href={venture.instagram}>
            @{venture.instagram.replace(/\/$/, "").split("/").pop()}
          </ExternalLink>
        )}
        {venture.secondaryLink && (
          <ExternalLink href={venture.secondaryLink.href}>
            {venture.secondaryLink.label}
          </ExternalLink>
        )}
        {venture.disclosure && (
          <small className="mt-3 text-xs leading-relaxed text-muted-foreground">{venture.disclosure}</small>
        )}
      </div>
    </Card>
  );
}
