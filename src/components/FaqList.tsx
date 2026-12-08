import ChatPill from './ChatPill';
import { translator } from '@/lib/i18n';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

/**
 * Questions and answers (shadcn Accordion): heading on the left, the list on the right.
 * Answers arrive as cleaned HTML from the server.
 */
export type FaqRow = { id: string; question: string; answer: string };

type Props = { title: string; subtitle?: string | null; faqs: FaqRow[]; ask?: { label: string; href: string } | null; /** wa.me link: adds a WhatsApp button under the heading. */ whatsapp?: string | null; lang?: string };

export default function FaqList({ title, subtitle, faqs, ask, whatsapp, lang }: Props) {
  const t = translator(lang);
  return (
    <section className="wrap mt-16 grid gap-8 md:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
      <div>
        <h2 className="text-[26px] leading-tight md:text-[32px]">{title}</h2>
        {subtitle && <p className="mt-2 text-[16px] text-muted-foreground">{subtitle}</p>}
        {ask && (
          <p className="mt-5 text-[16px]">
            {t('Still wondering?')} <a href={ask.href} className="font-semibold text-brand underline-offset-4 hover:underline">{ask.label}</a>
          </p>
        )}
        {whatsapp && <ChatPill full href={whatsapp} eyebrow={t('Questions about a trip?')} label={t('Chat on WhatsApp')} className="mt-5" />}
      </div>
      <Accordion type="single" collapsible className="border-t border-line">
        {faqs.map((f) => (
          <AccordionItem key={f.id} value={f.id} className="border-line">
            <AccordionTrigger className="py-5 text-left text-[17px] font-semibold hover:no-underline">{f.question}</AccordionTrigger>
            <AccordionContent className="prose-answer pb-5 text-[16px] leading-relaxed text-muted-foreground [&_a]:text-brand [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
              <div dangerouslySetInnerHTML={{ __html: f.answer }} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
