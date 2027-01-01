/**
 * Each loose object answers a click in its own way, then settles.
 * t is seconds since the click. A negative t means it is at rest.
 *
 * Offsets are in desk units (about half a metre). The mouse is the
 * exception: its mesh lives in the unscaled model, so its slide is tiny.
 */
export type WobbleId = 'duck' | 'plant' | 'mug' | 'floppies' | 'mouse';

export type WobblePose = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
};

const REST: WobblePose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };

/** How long each motion takes to die out. */
export const WOBBLE_SECONDS: Record<WobbleId, number> = {
  duck: 0.95,
  plant: 1.7,
  mug: 1.05,
  floppies: 0.75,
  mouse: 0.65
};

export const wobblePose = (id: WobbleId, t: number): WobblePose => {
  if (t < 0 || t > WOBBLE_SECONDS[id]) return REST;
  const fade = (decay: number) => Math.exp(-t * decay);

  switch (id) {
    case 'duck': {
      // Bobble: a nod, a side wag, and a little hop.
      const e = fade(4.2);
      return {
        x: 0,
        y: Math.abs(Math.sin(t * 30)) * 0.018 * e,
        z: 0,
        rx: Math.sin(t * 26) * 0.28 * e,
        ry: Math.sin(t * 17) * 0.1 * e,
        rz: Math.sin(t * 21) * 0.16 * e
      };
    }
    case 'plant': {
      // Slow sway from the pot, so the leaves travel and the pot barely does.
      const e = fade(1.5);
      return {
        x: 0,
        y: 0,
        z: 0,
        rx: Math.sin(t * 6.2 + 0.7) * 0.05 * e,
        ry: 0,
        rz: Math.sin(t * 6.2) * 0.11 * e
      };
    }
    case 'mug': {
      // The handle swings. The cup stays upright so it does not look spilt.
      const e = fade(3.4);
      return {
        x: 0,
        y: 0,
        z: 0,
        rx: Math.sin(t * 15) * 0.03 * e,
        ry: Math.sin(t * 12) * 0.45 * e,
        rz: 0
      };
    }
    case 'floppies': {
      // The pile skids and turns, like the top disk was flicked.
      const e = fade(5.5);
      const slip = Math.sin(t * 26);
      return {
        x: slip * 0.02 * e,
        y: 0,
        z: Math.cos(t * 26) * 0.008 * e,
        rx: 0,
        ry: slip * 0.32 * e,
        rz: 0
      };
    }
    case 'mouse': {
      // A nudge across the pad, plus a small yaw. No tip, so it stays flat.
      const e = fade(7);
      const nudge = Math.sin(t * 28);
      return {
        x: nudge * 0.004 * e,
        y: 0,
        z: Math.cos(t * 28) * 0.0016 * e,
        rx: 0,
        ry: nudge * 0.4 * e,
        rz: 0
      };
    }
  }
};
