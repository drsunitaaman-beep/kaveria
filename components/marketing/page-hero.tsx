import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

export interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}

/** Shared hero for public sub-pages. */
export function PageHero({ eyebrow, title, description, children }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden border-b border-ink-600/40">
      <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
        <div className="max-w-3xl space-y-5">
          <Badge tone="brand">{eyebrow}</Badge>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          <p className="text-lg leading-relaxed text-mist-400">{description}</p>
          {children}
        </div>
      </div>
    </section>
  );
}
