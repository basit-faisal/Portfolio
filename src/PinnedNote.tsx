/**
 * One cork-board sheet, opened. Clicking anywhere pins it back.
 */
import { useMemo } from 'react';
import { OFFICE_NOTE_TITLES, officePaperPreview, type PaperKey } from './three/officePapers';

type PinnedNoteProps = {
  note: PaperKey;
  onClose: () => void;
};

const PinnedNote = ({ note, onClose }: PinnedNoteProps) => {
  const src = useMemo(() => officePaperPreview(note), [note]);
  const title = OFFICE_NOTE_TITLES[note];

  return (
    <button
      type="button"
      onClick={onClose}
      className="absolute inset-0 z-40 flex cursor-pointer flex-col items-center justify-center gap-8 border-0 px-4"
      style={{
        background: 'rgba(6, 6, 10, 0.42)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)'
      }}
      aria-label={`Close ${title}`}
    >
      <img
        src={src}
        alt={title}
        draggable={false}
        className="h-auto w-auto max-h-[70vh] max-w-[min(880px,92vw)]"
        style={{ filter: 'drop-shadow(0 18px 40px rgba(0,0,0,0.45))' }}
      />
      <span className="font-pixel text-[13px] text-white/85">Click anywhere to put it back</span>
    </button>
  );
};

export default PinnedNote;
