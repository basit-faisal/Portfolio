/**
 * The desk stack, opened. Clicking anywhere puts the books back.
 */
import { readingStack } from './data/books';

type BookShelfProps = {
  onClose: () => void;
};

const BookShelf = ({ onClose }: BookShelfProps) => (
  <button
    type="button"
    onClick={onClose}
    className="absolute inset-0 z-40 flex cursor-pointer flex-col items-center justify-center gap-8 border-0 px-4"
    style={{
      background: 'rgba(6, 6, 10, 0.42)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)'
    }}
    aria-label="Close the books"
  >
    <div className="grid w-full max-w-[880px] grid-cols-4 items-end gap-3 px-2">
      {readingStack.map((book) => (
        <span
          key={book.title}
          className="flex aspect-[2/3] overflow-hidden text-left shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
          style={{ background: book.cloth, color: book.ink }}
        >
          <span className="w-[8px] shrink-0 sm:w-[12px]" style={{ background: book.accent }} aria-hidden="true" />
          <span
            className="flex min-w-0 flex-1 flex-col justify-between px-2 py-3 sm:px-3 sm:py-4"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            <span>
              <span className="block text-[13px] font-bold leading-tight sm:text-[16px]">{book.title}</span>
              <span className="mt-2 block text-[10px] leading-snug opacity-80 sm:text-[12px]">
                {book.subtitle}
              </span>
            </span>
            <span className="text-[10px] tracking-wide sm:text-[12px]">{book.author}</span>
          </span>
        </span>
      ))}
    </div>
    <span className="font-pixel text-[13px] text-white/85">Click anywhere to put them back</span>
  </button>
);

export default BookShelf;
