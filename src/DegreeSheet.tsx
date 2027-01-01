/**
 * The wall degree, opened. Clicking anywhere hangs it back up.
 */
import { degreePreview } from './degreeInk';

type DegreeSheetProps = {
  onClose: () => void;
};

const DegreeSheet = ({ onClose }: DegreeSheetProps) => (
  <button
    type="button"
    onClick={onClose}
    className="absolute inset-0 z-40 flex cursor-pointer flex-col items-center justify-center gap-8 border-0 px-4"
    style={{
      background: 'rgba(6, 6, 10, 0.42)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)'
    }}
    aria-label="Close the degree"
  >
    <img
      src={degreePreview()}
      alt="Bachelor of Science in Data Science, Ghulam Ishaq Khan Institute, awarded to Basit Faisal"
      draggable={false}
      className="h-auto w-auto max-h-[78vh] max-w-[min(520px,88vw)]"
      style={{ filter: 'drop-shadow(0 18px 40px rgba(0,0,0,0.45))' }}
    />
    <span className="font-pixel text-[13px] text-white/85">Click anywhere to put it back</span>
  </button>
);

export default DegreeSheet;
