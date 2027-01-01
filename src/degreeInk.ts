/**
 * A cartoon of the GIK Institute degree, hung on the office wall.
 *
 * The seal is the institute's own mark. The wording is only what was asked:
 * a bachelor's in data science from the Ghulam Ishaq Khan Institute of
 * Engineering Sciences and Technology. No year or grade is invented.
 */
import logoUrl from './assets/giki-logo.png';
import { ensureHandFont } from './notepadInk';

const WIDTH = 1000;
const HEIGHT = 1360;

const loadLogo = () => {
  const image = new Image();
  image.src = logoUrl;
  return image.decode().then(() => image);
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

const drawDegree = (ctx: CanvasRenderingContext2D, logo: HTMLImageElement) => {
  const { width, height } = ctx.canvas;

  ctx.fillStyle = '#6b4128';
  roundRect(ctx, 0, 0, width, height, 28);
  ctx.fill();

  ctx.fillStyle = '#f4ead2';
  roundRect(ctx, 28, 28, width - 56, height - 56, 16);
  ctx.fill();

  ctx.strokeStyle = '#c6a15b';
  ctx.lineWidth = 8;
  roundRect(ctx, 52, 52, width - 104, height - 104, 10);
  ctx.stroke();

  ctx.strokeStyle = '#19204c';
  ctx.lineWidth = 3;
  roundRect(ctx, 68, 68, width - 136, height - 136, 8);
  ctx.stroke();

  // Corner stars, so it reads as a drawn certificate rather than a scan.
  ctx.fillStyle = '#c6a15b';
  [ [96, 96], [width - 96, 96], [96, height - 96], [width - 96, height - 96] ].forEach(
    ([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  );

  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, 300, 168, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(logo, width / 2 - 168, 300 - 168, 336, 336);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#19204c';
  ctx.font = '700 34px Georgia, "Times New Roman", serif';
  ctx.fillText('Ghulam Ishaq Khan Institute', width / 2, 530);
  ctx.font = '400 26px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#3d4a73';
  ctx.fillText('of Engineering Sciences and Technology', width / 2, 568);

  ctx.strokeStyle = '#c6a15b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 650);
  ctx.lineTo(width - 220, 650);
  ctx.stroke();

  ctx.fillStyle = '#6b4128';
  ctx.font = '400 28px Georgia, "Times New Roman", serif';
  ctx.fillText('has conferred upon', width / 2, 720);

  ctx.fillStyle = '#1c2744';
  ctx.font = '700 78px "Note Hand", "Segoe Script", cursive';
  ctx.fillText('Basit Faisal', width / 2, 820);

  ctx.fillStyle = '#6b4128';
  ctx.font = '400 28px Georgia, "Times New Roman", serif';
  ctx.fillText('the degree of', width / 2, 890);

  ctx.fillStyle = '#19204c';
  ctx.font = '700 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Bachelor of Science', width / 2, 970);
  ctx.font = '700 40px Georgia, "Times New Roman", serif';
  ctx.fillText('in Data Science', width / 2, 1030);

  ctx.fillStyle = '#3d4a73';
  ctx.font = '400 26px Georgia, "Times New Roman", serif';
  ctx.fillText('Faculty of Computer Science', width / 2, 1120);
  ctx.fillText('and Engineering', width / 2, 1156);
};

let previewUrl: string | null = null;
let pending: Promise<HTMLCanvasElement> | null = null;

/** Drawn once the seal and the handwritten name are both ready. */
export const loadDegreeCanvas = () => {
  if (!pending) {
    pending = Promise.all([ensureHandFont(), loadLogo()]).then(([, logo]) => {
      const canvas = document.createElement('canvas');
      canvas.width = WIDTH;
      canvas.height = HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not draw the degree');
      drawDegree(ctx, logo);
      previewUrl = canvas.toDataURL('image/png');
      return canvas;
    });
  }
  return pending;
};

export const degreePreview = () => {
  if (!previewUrl) throw new Error('The degree is not drawn yet');
  return previewUrl;
};
