/**
 * The desk pad, opened. Clicking anywhere lays it back down.
 */
import { useEffect, useState } from 'react';
import { ensureHandFont, notepadPreview } from './notepadInk';

type NotepadSheetProps = {
  onClose: () => void;
};

const NotepadSheet = ({ onClose }: NotepadSheetProps) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    ensureHandFont()
      .then(() => {
        if (alive) setSrc(notepadPreview());
      })
      .catch(() => {
        if (alive) setSrc(notepadPreview());
      });
    return () => {
      alive = false;
    };
  }, []);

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
      aria-label="Close the notepad"
    >
      {src && (
        <img
          src={src}
          alt="Look into: the book, quoting both sides, the stream"
          draggable={false}
          className="h-auto w-auto max-h-[74vh] max-w-[min(640px,90vw)]"
          style={{ filter: 'drop-shadow(0 18px 40px rgba(0,0,0,0.45))' }}
        />
      )}
      <span className="font-pixel text-[13px] text-white/85">Click anywhere to put it back</span>
    </button>
  );
};

export default NotepadSheet;
