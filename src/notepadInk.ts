/**
 * The page open on the desk pad.
 *
 * Written as notes, not as a copy of a vendor page. The facts underneath:
 *   L1 is top of book (best bid, best ask, last print). L2 is depth summed
 *     at each price, market-by-price. Order-by-order depth is what people
 *     nickname L3; for Nasdaq stocks the full displayed book is TotalView.
 *     "Level 3" is not a standard name for that feed.
 *   Avellaneda & Stoikov, Quantitative Finance 2008: reservation price
 *     r = s − q γ σ² (T − t). A long inventory pulls it below the mid.
 *   NiFi ConsumeKafka turns Kafka records into FlowFiles. Spark Structured
 *     Streaming reads a topic with readStream.format("kafka") and uses
 *     withWatermark so a late event can still update its window.
 */
import handUrl from './assets/fonts/Caveat.ttf';

const HAND_FAMILY = 'Note Hand';

const wobble = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 48271) % 0x7fffffff;
    return state / 0x7fffffff;
  };
};

export const ensureHandFont = async () => {
  const probe = `80px "${HAND_FAMILY}"`;
  if (document.fonts.check(probe)) return;
  const face = new FontFace(HAND_FAMILY, `url(${handUrl})`, { weight: '400 700' });
  await face.load();
  document.fonts.add(face);
};

type Line = { text: string; heading?: boolean };

const LINES: Line[] = [
  { text: 'Look into', heading: true },
  { text: '' },
  { text: 'the book', heading: true },
  { text: 'L1   best bid, best ask, last print' },
  { text: 'L2   size waiting at each price' },
  { text: 'then one order at a time, and where' },
  { text: 'it stands in the queue' },
  { text: 'Nasdaq ships that book as TotalView' },
  { text: 'L3 is only the nickname' },
  { text: '' },
  { text: 'quoting both sides', heading: true },
  { text: 'Avellaneda and Stoikov, 2008' },
  { text: 'the reservation sits off the mid' },
  { text: 'r = s - q * gamma * vol^2 * (T-t)' },
  { text: 'long the stock, the bid steps down' },
  { text: '' },
  { text: 'the stream', heading: true },
  { text: 'prints land on Kafka' },
  { text: 'NiFi folds them into a FlowFile' },
  { text: 'Spark reads the topic as a stream' },
  { text: 'a watermark holds the late ones' },
  { text: 'then the old window is dropped' }
];

const drawPage = (ctx: CanvasRenderingContext2D) => {
  const { width, height } = ctx.canvas;

  ctx.fillStyle = '#f3ecdc';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#b9cbe4';
  ctx.lineWidth = 2;
  for (let y = 108; y < height - 24; y += 46) {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(width - 36, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#d36a6a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(92, 28);
  ctx.lineTo(92, height - 28);
  ctx.stroke();

  const family = `"${HAND_FAMILY}", "Segoe Script", "Bradley Hand", cursive`;
  const rand = wobble(41);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#243044';

  let y = 96;
  LINES.forEach((line) => {
    if (!line.text) {
      y += 16;
      return;
    }

    const size = line.heading ? 46 : 36;
    ctx.font = `${line.heading ? 700 : 560} ${size}px ${family}`;
    let x = line.heading ? 118 : 124;

    Array.from(line.text).forEach((ch) => {
      const gap = ctx.measureText(ch).width * (ch === ' ' ? 1.15 : 0.98);
      ctx.save();
      ctx.translate(x, y + (rand() - 0.5) * 3);
      ctx.rotate((rand() - 0.5) * 0.04);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      x += gap;
    });

    y += 46;
  });
};

export const NOTEPAD_WIDTH = 980;
export const NOTEPAD_HEIGHT = 1100;

export const createNotepadCanvas = () => {
  const canvas = document.createElement('canvas');
  canvas.width = NOTEPAD_WIDTH;
  canvas.height = NOTEPAD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not draw the notepad');
  drawPage(ctx);
  return canvas;
};

let previewUrl: string | null = null;

/** The same page, large enough to read once the pad is picked up. */
export const notepadPreview = () => {
  if (!previewUrl) previewUrl = createNotepadCanvas().toDataURL('image/png');
  return previewUrl;
};
