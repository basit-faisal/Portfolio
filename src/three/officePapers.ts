/**
 * Printouts and stickies pinned up in the office.
 *
 * Every line is a standard result, written out so it stays checkable:
 *   Black & Scholes, "The Pricing of Options and Corporate Liabilities", 1973
 *     (European call, no dividends; N is the standard normal CDF)
 *   Put-call parity for that same contract, which follows from no-arbitrage
 *     and does not depend on the Black-Scholes dynamics
 *   Geometric Brownian motion and its lognormal transition
 *   Sharpe, "Mutual Fund Performance", Journal of Business, 1966
 *   CAPM: Sharpe, Journal of Finance, 1964; Lintner, Review of Economics
 *     and Statistics, 1965. Beta is Cov(Ri, Rm) / Var(Rm)
 *   Call greeks in the no-dividend Black-Scholes model
 *   Medallion layers are the Databricks bronze / silver / gold layout;
 *     SCD Type 2 is Kimball's row-per-version history
 *
 * The payoff chart is the contract payoff (S − K)+, not a fitted price.
 * The density is the exact lognormal pdf of S_T under GBM for the parameters
 * printed on the sheet, not a market series.
 */
export type PaperKey = 'poster' | 'density' | 'sharpe' | 'greeks' | 'pipeline';

export const OFFICE_NOTE_TITLES: Record<PaperKey, string> = {
  poster: 'Pricing sheet',
  density: 'Density of S at T',
  sharpe: 'Sharpe and CAPM',
  greeks: 'Call greeks',
  pipeline: 'In the warehouse'
};

const INK = '#1a1a1a';
const MUTED = '#3d3a34';
const RULE = '#c9c1b0';

const canvasOf = (
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void
) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not draw an office note');
  paint(ctx);
  return canvas;
};

const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** Lognormal density of S_T. m is E[ln S_T], s is Std[ln S_T]. */
const lognormalPdf = (x: number, m: number, s: number) => {
  const z = (Math.log(x) - m) / s;
  return Math.exp(-0.5 * z * z) / (x * s * Math.sqrt(2 * Math.PI));
};

/**
 * European call payoff, plus the lognormal density of S_T under GBM.
 * Parameters of the density are printed on the sheet.
 */
const drawPoster = (ctx: CanvasRenderingContext2D) => {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  ctx.fillStyle = '#f4efe4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d9d0c0';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  ctx.fillStyle = INK;
  ctx.font = '700 72px Georgia, "Times New Roman", serif';
  ctx.fillText('Pricing sheet', 48, 100);
  ctx.font = '400 34px Georgia, "Times New Roman", serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('European, no dividends. N = standard normal CDF.', 48, 148);

  // --- payoff --------------------------------------------------------------
  const plot = { x: 48, y: 190, w: 820, h: 760 };
  ctx.fillStyle = '#fbf8f2';
  ctx.fillRect(plot.x, plot.y, plot.w, plot.h);
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 3;
  ctx.strokeRect(plot.x, plot.y, plot.w, plot.h);

  ctx.fillStyle = INK;
  ctx.font = '700 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Call payoff  (S − K)+', plot.x + 28, plot.y + 58);
  ctx.font = '400 30px Georgia, "Times New Roman", serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('At expiry, not the premium. K = 100.', plot.x + 28, plot.y + 102);

  const sMin = 40;
  const sMax = 170;
  const k = 100;
  const payMax = sMax - k;
  const gx = plot.x + 78;
  const gy = plot.y + 150;
  const gw = plot.w - 120;
  const gh = plot.h - 230;

  ctx.strokeStyle = '#e4dccb';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    const y = gy + (gh * i) / 4;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + gw, y);
    ctx.stroke();
  }

  const X = (s: number) => gx + ((s - sMin) / (sMax - sMin)) * gw;
  const Y = (p: number) => gy + gh - (p / payMax) * gh;

  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.stroke();

  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(X(sMin), Y(0));
  ctx.lineTo(X(k), Y(0));
  ctx.lineTo(X(sMax), Y(sMax - k));
  ctx.stroke();

  ctx.strokeStyle = '#8d2d2d';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(X(k), gy);
  ctx.lineTo(X(k), gy + gh);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#8d2d2d';
  ctx.font = '700 28px Georgia, "Times New Roman", serif';
  ctx.fillText('K', X(k) - 10, gy + gh + 36);
  ctx.fillStyle = MUTED;
  ctx.font = '400 26px Georgia, "Times New Roman", serif';
  ctx.fillText('S', gx + gw - 16, gy + gh + 36);
  ctx.fillText('payoff', gx - 8, gy - 8);

  // --- formulas ------------------------------------------------------------
  const textX = 920;
  ctx.fillStyle = INK;
  ctx.font = '700 48px Georgia, "Times New Roman", serif';
  ctx.fillText('Black–Scholes call', textX, 250);
  ctx.font = '400 32px Georgia, "Times New Roman", serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('Black & Scholes, 1973', textX, 298);

  ctx.fillStyle = INK;
  ctx.font = '700 34px "Courier New", Courier, monospace';
  const lines = [
    'C = S N(d1)',
    '  − K e^(−rT) N(d2)',
    '',
    'd1 = [ln(S/K)',
    '  + (r + σ²/2) T]',
    '  / (σ √T)',
    'd2 = d1 − σ √T',
    '',
    'Parity, any model:',
    'C − P = S − K e^(−rT)',
    '',
    'dS = μ S dt + σ S dW',
    'Sharpe = (E[R] − Rf) / σ'
  ];
  lines.forEach((line, index) => {
    ctx.fillText(line, textX, 360 + index * 46);
  });
};

/** Exact lognormal density, parameters written on the note. */
const drawDensity = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = '#f4efe4';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  ctx.fillStyle = INK;
  ctx.font = '700 58px Georgia, "Times New Roman", serif';
  ctx.fillText('Density of S at T', 44, 78);
  ctx.font = '400 30px Georgia, "Times New Roman", serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('GBM.  S0 = 100,  μ = 0.08,  σ = 0.20,  T = 1', 44, 122);

  const s0 = 100;
  const mu = 0.08;
  const sigma = 0.2;
  const t = 1;
  const m = Math.log(s0) + (mu - 0.5 * sigma * sigma) * t;
  const s = sigma * Math.sqrt(t);
  const median = Math.exp(m);

  const x0 = 64;
  const y0 = 168;
  const gw = 980;
  const gh = 460;
  const sMin = 50;
  const sMax = 190;

  let peak = 0;
  for (let i = 0; i <= 200; i += 1) {
    const sT = sMin + ((sMax - sMin) * i) / 200;
    peak = Math.max(peak, lognormalPdf(sT, m, s));
  }

  ctx.strokeStyle = '#e4dccb';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    const y = y0 + (gh * i) / 4;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + gw, y);
    ctx.stroke();
  }

  const X = (v: number) => x0 + ((v - sMin) / (sMax - sMin)) * gw;
  const Y = (p: number) => y0 + gh - (p / (peak * 1.08)) * gh;

  ctx.beginPath();
  ctx.moveTo(X(sMin), Y(lognormalPdf(sMin, m, s)));
  for (let i = 1; i <= 200; i += 1) {
    const sT = sMin + ((sMax - sMin) * i) / 200;
    ctx.lineTo(X(sT), Y(lognormalPdf(sT, m, s)));
  }
  ctx.strokeStyle = '#1d4e89';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.strokeStyle = '#8d2d2d';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(X(median), y0);
  ctx.lineTo(X(median), y0 + gh);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#8d2d2d';
  ctx.font = '700 30px Georgia, "Times New Roman", serif';
  ctx.fillText(`median ${median.toFixed(1)}`, X(median) + 12, y0 + 36);

  ctx.fillStyle = INK;
  ctx.font = '400 30px "Courier New", Courier, monospace';
  ctx.fillText('pdf of ln S_T ~ N( ln S0 + (μ − σ²/2) T , σ² T )', 44, 700);
  ctx.fillStyle = MUTED;
  ctx.font = '400 28px Georgia, "Times New Roman", serif';
  ctx.fillText('Median marked. This is the model density, not a price history.', 44, 748);
};

const sticky = (
  ctx: CanvasRenderingContext2D,
  colour: string,
  lines: Array<{ text: string; bold?: boolean }>
) => {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = colour;
  roundRect(ctx, 0, 0, width, height, 28);
  ctx.fill();

  // The strip a pin goes through.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.fillRect(0, 0, width, 36);

  let y = 120;
  lines.forEach((line) => {
    ctx.fillStyle = INK;
    ctx.font = `${line.bold ? 700 : 500} ${line.bold ? 58 : 46}px Georgia, "Times New Roman", serif`;
    ctx.fillText(line.text, 48, y);
    y += line.bold ? 78 : 64;
  });
};

const drawSharpe = (ctx: CanvasRenderingContext2D) => {
  sticky(ctx, '#f6de6b', [
    { text: 'Sharpe, 1966', bold: true },
    { text: '(E[R] − Rf) / σ' },
    { text: 'CAPM', bold: true },
    { text: 'E[R] = Rf + β (E[Rm] − Rf)' },
    { text: 'β = Cov(Ri, Rm) / Var(Rm)' },
    { text: 'Sharpe 1964, Lintner 1965' }
  ]);
};

const drawGreeks = (ctx: CanvasRenderingContext2D) => {
  sticky(ctx, '#f3b4c8', [
    { text: 'Call greeks', bold: true },
    { text: 'Δ = N(d1)' },
    { text: 'Γ = φ(d1) / (S σ √T)' },
    { text: 'vega = S φ(d1) √T' },
    { text: 'φ = standard normal pdf' },
    { text: 'no dividend yield' }
  ]);
};

const drawPipeline = (ctx: CanvasRenderingContext2D) => {
  sticky(ctx, '#c7e4b0', [
    { text: 'In the warehouse', bold: true },
    { text: 'bronze → silver → gold' },
    { text: 'dbt: one model, one SELECT' },
    { text: 'tests guard the grain' },
    { text: 'SCD2: valid_from, valid_to' },
    { text: 'Kimball type 2 history' }
  ]);
};

const SHEETS: Record<PaperKey, () => HTMLCanvasElement> = {
  poster: () => canvasOf(1800, 1000, drawPoster),
  density: () => canvasOf(1100, 800, drawDensity),
  sharpe: () => canvasOf(1100, 760, drawSharpe),
  greeks: () => canvasOf(1100, 760, drawGreeks),
  pipeline: () => canvasOf(1100, 760, drawPipeline)
};

/** A fresh set of the pinned sheets, for the wall textures. */
export const createOfficeCanvases = (): Record<PaperKey, HTMLCanvasElement> => ({
  poster: SHEETS.poster(),
  density: SHEETS.density(),
  sharpe: SHEETS.sharpe(),
  greeks: SHEETS.greeks(),
  pipeline: SHEETS.pipeline()
});

const previews = new Map<PaperKey, string>();

/** The same sheet, as an image the inspect overlay can show at reading size. */
export const officePaperPreview = (key: PaperKey) => {
  const cached = previews.get(key);
  if (cached) return cached;
  const url = SHEETS[key]().toDataURL('image/png');
  previews.set(key, url);
  return url;
};

