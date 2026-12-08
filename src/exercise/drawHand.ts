/**
 * Draws the tracked hand over the camera picture (or, in the demonstration, on its own).
 *
 * Pure drawing: it is handed landmarks and a little state, and paints one frame.
 * Drawn like the walkthrough's overlay: thin white bones over a dark edge, the
 * injured finger in gold, small white joints. No glow and no halo. Nothing here
 * shows a number.
 */
import { FINGER_CHAIN, HAND_BONES, type HandFrame, type Point3 } from '../domain/exercise';
import type { Finger } from '../domain/types';

const GOLD = '236, 180, 36';
const SHADE = '8, 14, 28';
const WHITE = '255, 255, 255';
const NAVY_FLESH = '52, 70, 107';

export interface DrawOptions {
  /** CSS pixel size of the canvas. */
  width: number;
  height: number;
  /** Size of the picture the landmarks refer to, in its own pixels. */
  sourceWidth: number;
  sourceHeight: number;
  /** 'cover' matches a camera picture shown with object-fit: cover. 'contain' keeps the whole drawn hand in view. */
  fit: 'cover' | 'contain';
  /** True for a selfie camera, which is shown flipped like a mirror. */
  mirrored: boolean;
  /** Draw a solid stylised hand under the skeleton: the demonstration where the porcelain hand cannot be drawn. */
  solid: boolean;
  /** The fingers drawn in gold: the injured ones, or whichever were picked on the screen. Any number, or none. */
  marked: readonly Finger[];
  /** False while the hand is in view but not yet counted (framing, settling). Drawn dimmer. */
  active: boolean;
  /** Milliseconds since the last completed repetition, or null. */
  sinceRep: number | null;
}

interface Pixel {
  x: number;
  y: number;
}

/** Landmarks to canvas pixels, matching a picture shown with `object-fit: cover`. */
function project(points: Point3[], options: DrawOptions): Pixel[] {
  const { width, height, sourceWidth, sourceHeight, mirrored, fit } = options;
  const scale =
    fit === 'contain' ? Math.min(width / sourceWidth, height / sourceHeight) : Math.max(width / sourceWidth, height / sourceHeight);
  const offsetX = (width - sourceWidth * scale) / 2;
  const offsetY = (height - sourceHeight * scale) / 2;
  return points.map((point) => {
    const x = offsetX + point.x * sourceWidth * scale;
    return { x: mirrored ? width - x : x, y: offsetY + point.y * sourceHeight * scale };
  });
}

function boneFinger(a: number, b: number): Finger | null {
  for (const finger of Object.keys(FINGER_CHAIN) as Finger[]) {
    const chain = FINGER_CHAIN[finger];
    if (chain.includes(a as never) && chain.includes(b as never)) return finger;
  }
  return null;
}

function line(ctx: CanvasRenderingContext2D, a: Pixel, b: Pixel): void {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

export function drawHand(ctx: CanvasRenderingContext2D, frame: HandFrame | null, options: DrawOptions): void {
  const { width, height, marked, active, sinceRep, solid } = options;
  ctx.clearRect(0, 0, width, height);
  if (!frame) return;

  const p = project(frame.image, options);
  const palm = [0, 5, 9, 13, 17].reduce((sum, index) => ({ x: sum.x + p[index].x / 5, y: sum.y + p[index].y / 5 }), { x: 0, y: 0 });
  // Wrist to the middle knuckle: a steady measure of how big the hand is on screen.
  const size = Math.max(24, Math.hypot(p[9].x - p[0].x, p[9].y - p[0].y));
  const strength = active ? 1 : 0.62;
  const core = Math.min(4.5, Math.max(1.6, size * 0.032));

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (solid) {
    // Only where the porcelain hand cannot be drawn: the demonstration has no picture behind it, so the hand is given some body.
    ctx.strokeStyle = `rgb(${NAVY_FLESH})`;
    ctx.fillStyle = `rgb(${NAVY_FLESH})`;
    ctx.beginPath();
    for (const [step, index] of [0, 1, 5, 9, 13, 17].entries()) {
      if (step === 0) ctx.moveTo(p[index].x, p[index].y);
      else ctx.lineTo(p[index].x, p[index].y);
    }
    ctx.closePath();
    ctx.lineWidth = size * 0.34;
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = size * 0.3;
    for (const [a, b] of HAND_BONES) if (boneFinger(a, b)) line(ctx, p[a], p[b]);
    ctx.lineWidth = size * 0.36;
    line(ctx, p[0], p[1]);
  }

  // A white ring that opens out from the palm when a repetition is counted.
  if (sinceRep !== null && sinceRep < 800) {
    const t = sinceRep / 800;
    ctx.strokeStyle = `rgba(${WHITE}, ${0.7 * (1 - t)})`;
    ctx.lineWidth = Math.max(1.2, core * 1.2 * (1 - t));
    ctx.beginPath();
    ctx.arc(palm.x, palm.y, size * (0.5 + t * 1.9), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bones: a dark edge so the line reads over anything, then the line itself.
  for (const pass of ['under', 'over'] as const) {
    for (const [a, b] of HAND_BONES) {
      const finger = boneFinger(a, b);
      const gold = finger !== null && marked.includes(finger);
      if (pass === 'under') {
        ctx.strokeStyle = `rgba(${SHADE}, ${0.55 * strength})`;
        ctx.lineWidth = core + 2.5;
      } else {
        ctx.strokeStyle = `rgba(${gold ? GOLD : WHITE}, ${(gold ? 0.98 : finger ? 0.86 : 0.55) * strength})`;
        ctx.lineWidth = gold ? core * 1.15 : core;
      }
      line(ctx, p[a], p[b]);
    }
  }

  // Joints: small and white, so the hand reads before the drawing does.
  for (const point of p) {
    const radius = core * 0.72;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius + 1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${SHADE}, ${0.45 * strength})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${WHITE}, ${strength})`;
    ctx.fill();
  }
}
