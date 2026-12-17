import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Scale } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { Alert } from "@/components/ui/alert";
import { LEGAL_DOCS, legalDocBySlug } from "@/content/legal";

interface LegalPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return LEGAL_DOCS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: LegalPageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = legalDocBySlug(slug);
  if (!doc) return { title: "Legal" };
  return { title: doc.title, description: doc.summary };
}

export default async function LegalPage({ params }: LegalPageProps) {
  const { slug } = await params;
  const doc = legalDocBySlug(slug);
  if (!doc) notFound();

  const others = LEGAL_DOCS.filter((item) => item.slug !== doc.slug);

  return (
    <>
      <MarketingHeader />
      <main id="main-content" className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-sm text-mist-400 transition-colors hover:text-mist-100"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>

          <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-mist-500">
                <Scale className="size-3.5" aria-hidden="true" />
                Legal documents
              </p>
              <nav aria-label="Legal documents" className="space-y-1">
                {LEGAL_DOCS.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/legal/${item.slug}`}
                    aria-current={item.slug === doc.slug ? "page" : undefined}
                    className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                      item.slug === doc.slug
                        ? "bg-electric-500/10 font-medium text-electric-300"
                        : "text-mist-400 hover:bg-ink-800 hover:text-mist-100"
                    }`}
                  >
                    {item.title}
                  </Link>
                ))}
              </nav>
            </aside>

            <article className="min-w-0 max-w-3xl">
              <h1 className="mb-2 text-3xl font-semibold tracking-tight sm:text-4xl">{doc.title}</h1>
              <p className="mb-4 text-mist-400">{doc.summary}</p>
              <p className="mb-6 text-xs uppercase tracking-widest text-mist-500">
                Status: {doc.updated}
              </p>

              <Alert tone="warning" className="mb-8" title="Draft document">
                This document describes the real product but is a working draft. It
                still needs review by a qualified Indian legal professional before
                launch. It is not legal advice.
              </Alert>

              <div className="space-y-8">
                {doc.sections.map((section) => (
                  <section key={section.heading}>
                    <h2 className="mb-2 text-lg font-semibold text-mist-100">{section.heading}</h2>
                    {section.paragraphs?.map((paragraph) => (
                      <p key={paragraph.slice(0, 40)} className="mb-3 text-sm leading-relaxed text-mist-400">
                        {paragraph}
                      </p>
                    ))}
                    {section.bullets ? (
                      <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-mist-400 marker:text-electric-400">
                        {section.bullets.map((bullet) => (
                          <li key={bullet.slice(0, 40)}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                ))}
              </div>

              <div className="divider-gradient my-10" />
              <div className="flex flex-wrap gap-3">
                {others.slice(0, 3).map((item) => (
                  <Link
                    key={item.slug}
                    href={`/legal/${item.slug}`}
                    className="rounded-lg border border-ink-600 px-3 py-2 text-sm text-mist-300 transition-colors hover:border-electric-500/40 hover:text-mist-100"
                  >
                    {item.title}
                  </Link>
                ))}
              </div>
            </article>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
