import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { PageHeader } from '@/components/layout/page-header';

const legalDocumentSchema = z.object({
  title: z.string(),
  updated: z.string(),
  intro: z.string(),
  sections: z.array(
    z.object({
      id: z.string(),
      heading: z.string(),
      paragraphs: z.array(z.string()),
      items: z.array(z.string()).optional(),
    }),
  ),
});

type LegalDocumentProps = Readonly<{ document: 'privacy' | 'terms' }>;

export function LegalDocument({ document }: LegalDocumentProps) {
  const t = useTranslations('Legal');
  const content = legalDocumentSchema.parse(t.raw(document));

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
      <PageHeader title={content.title} description={content.updated} />
      <p className="text-muted-foreground">{content.intro}</p>
      {content.sections.map((section) => (
        <section
          key={section.id}
          aria-labelledby={`legal-${section.id}`}
          className="flex flex-col gap-3"
        >
          <h2 id={`legal-${section.id}`} className="text-lg font-semibold tracking-tight">
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {section.items ? (
            <ul className="list-disc space-y-1 pl-6">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </article>
  );
}
