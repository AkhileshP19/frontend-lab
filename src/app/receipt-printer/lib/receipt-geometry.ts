import type { TearSignature } from "../types";

export const RECEIPT_WIDTH = 310;
export const RECEIPT_TEETH_COUNT = 31;
export const JAGGED_EDGE_HEIGHT = 8;

export const DEFAULT_TEAR_SIGNATURE: TearSignature = {
  angle: 0,
  speed: 0.25,
  direction: "center",
  seed: 1337,
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a deterministic jagged top edge SVG path seeded from the final
 * tear angle and speed so fast crooked rips look slightly ragged while slow
 * or keyboard tears look cleaner.
 */
export function buildSeededTopJaggedPath(
  width = RECEIPT_WIDTH,
  teeth = RECEIPT_TEETH_COUNT,
  height = JAGGED_EDGE_HEIGHT,
  signature: TearSignature = DEFAULT_TEAR_SIGNATURE,
): string {
  const rand = mulberry32(signature.seed || 1337);
  const step = width / teeth;
  const raggedness = Math.min(1, Math.max(0, signature.speed));
  const slant = Math.max(-1, Math.min(1, signature.angle / 18));

  const baseline = height - 1;
  let d = `M 0 ${height + 1} L 0 ${baseline.toFixed(2)} `;

  for (let i = 0; i < teeth; i++) {
    const t = (i + 0.5) / teeth; // 0..1 across width
    const slantBias = slant * (t - 0.5) * (1.2 + raggedness * 1.4);

    // Slight tooth irregularity scaled by rip speed
    const peakJitter = (rand() - 0.5) * (1.2 + raggedness * 3.8);
    const valleyJitter = (rand() - 0.5) * (0.6 + raggedness * 2.1);
    const xJitter = (rand() - 0.5) * step * (0.08 + raggedness * 0.24);

    const peakX = (i + 0.5) * step + xJitter;
    const peakY = Math.max(
      0.2,
      Math.min(height - 2.2, 1.4 + peakJitter + slantBias),
    );
    const rightX = (i + 1) * step;
    const rightY = Math.max(
      2.6,
      Math.min(height, baseline - 0.8 + valleyJitter + slantBias * 0.65),
    );

    d += `L ${peakX.toFixed(2)} ${peakY.toFixed(2)} L ${rightX.toFixed(2)} ${rightY.toFixed(2)} `;
  }

  return `${d}L ${width} ${height + 1} Z`;
}

export function buildBottomJaggedPath(
  width = RECEIPT_WIDTH,
  teeth = RECEIPT_TEETH_COUNT,
  height = 7,
): string {
  const step = width / teeth;
  let d = `M 0 0 L ${width} 0 L ${width} 1 `;
  for (let i = teeth; i > 0; i--) {
    const valleyX = (i - 0.5) * step;
    const leftX = (i - 1) * step;
    d += `L ${valleyX.toFixed(2)} ${height} L ${leftX.toFixed(2)} 1 `;
  }
  return `${d}Z`;
}

export function buildSawtoothPath(
  width: number,
  teeth: number,
  height: number,
): string {
  const step = width / teeth;
  let d = `M 0 0 L ${width} 0 L ${width} 1 `;
  for (let i = teeth; i > 0; i--) {
    const midX = (i - 0.5) * step;
    const leftX = (i - 1) * step;
    d += `L ${midX.toFixed(2)} ${height} L ${leftX.toFixed(2)} 1 `;
  }
  return `${d}Z`;
}

export function buildBarcodeBars(value: string): {
  bars: Array<{ x: number; w: number }>;
  totalWidth: number;
} {
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 6;

  // Start guard
  bars.push({ x: cursor, w: 2 });
  cursor += 4;
  bars.push({ x: cursor, w: 1.5 });
  cursor += 4;

  for (let i = 0; i < value.length; i++) {
    const digit = value.charCodeAt(i) % 10;
    const pattern = [
      (digit % 3) + 1.2,
      ((digit >> 1) % 2) + 1.3,
      ((digit + 2) % 3) + 1,
      (digit % 2) + 1.4,
    ];
    bars.push({ x: cursor, w: pattern[0] });
    cursor += pattern[0] + pattern[1];
    bars.push({ x: cursor, w: pattern[2] });
    cursor += pattern[2] + pattern[3];
  }

  // Quiet middle spacer + end guard
  cursor += 1.5;
  bars.push({ x: cursor, w: 1.5 });
  cursor += 3.5;
  bars.push({ x: cursor, w: 2.2 });
  cursor += 8.2;

  return { bars, totalWidth: cursor };
}

export const STATIC_BOTTOM_JAGGED_PATH = buildBottomJaggedPath(
  RECEIPT_WIDTH,
  RECEIPT_TEETH_COUNT,
  7,
);
