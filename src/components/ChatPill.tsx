import { cn } from 'cn';
import WhatsAppIcon from './WhatsAppIcon';

/**
 * "Questions? / Chat on WhatsApp": a tinted pill with the icon in a circle. Inside the
 * header (group/h) it turns glassy over the hero video. On narrow screens only the
 * circle shows.
 */
type Props = { href: string; eyebrow: string; label: string; className?: string; /** Keep the text on narrow screens too (outside the header). */ full?: boolean };

export default function ChatPill({ href, eyebrow, label, className, full }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      aria-label={label}
      className={cn(
        full
          ? 'group/chat inline-flex shrink-0 items-center gap-2.5 rounded-full border border-[#25d366]/45 bg-[#25d366]/10 p-1 pr-5 transition-colors hover:bg-[#25d366]/18'
          : 'group/chat flex shrink-0 items-center gap-2.5 rounded-full border border-[#25d366]/45 bg-[#25d366]/10 p-1 transition-colors hover:bg-[#25d366]/18 md:pr-5 max-md:border-0 max-md:bg-transparent max-md:p-0',
        'group-data-[clear=true]/h:border-white/30 group-data-[clear=true]/h:bg-white/10 group-data-[clear=true]/h:hover:bg-white/20',
        className,
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#25d366] text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25)] transition-transform group-hover/chat:scale-105">
        <WhatsAppIcon className="size-[22px]" />
      </span>
      <span className={cn('flex flex-col leading-tight', !full && 'max-md:hidden')}>
        <span className="text-[12px] text-muted-foreground group-data-[clear=true]/h:text-white/75">{eyebrow}</span>
        <span className="text-[15px] font-semibold">{label}</span>
      </span>
    </a>
  );
}
