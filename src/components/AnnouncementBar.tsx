import { PikaIcon } from '@pikaicons/react';
import { ArrowRightIcon, MultipleCrossCancelIcon } from '@pikaicons/core-free';

/**
 * A one-line notice above the header. The whole bar links when there is a link; the
 * close button hides it. Its height is ANNOUNCEMENT_HEIGHT, for anything placed below it.
 */
export const ANNOUNCEMENT_HEIGHT = 40;

type Props = { text: string; href?: string | null; onClose: () => void; labels?: { region: string; close: string } };

export default function AnnouncementBar({ text, href, onClose, labels = { region: 'Announcement', close: 'Close announcement' } }: Props) {
  const external = !!href && /^https?:\/\//.test(href);
  const body = (
    <>
      <span className="truncate">{text}</span>
      {href && <PikaIcon icon={ArrowRightIcon} size={15} className="shrink-0 transition-transform group-hover/a:translate-x-0.5" />}
    </>
  );
  return (
    <div className="relative flex items-center bg-brand text-white" style={{ height: ANNOUNCEMENT_HEIGHT }} role="region" aria-label={labels.region}>
      {href ? (
        <a
          href={href}
          {...(external ? { target: '_blank', rel: 'noopener' } : {})}
          className="group/a mx-auto flex max-w-[calc(100%-6rem)] items-center gap-2 text-[14px] font-medium underline-offset-4 hover:underline"
        >
          {body}
        </a>
      ) : (
        <p className="mx-auto flex max-w-[calc(100%-6rem)] items-center gap-2 text-[14px] font-medium">{body}</p>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={labels.close}
        className="absolute right-2 grid size-8 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white md:right-4"
      >
        <PikaIcon icon={MultipleCrossCancelIcon} size={16} />
      </button>
    </div>
  );
}
