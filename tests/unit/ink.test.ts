import { describe, expect, it } from 'vitest';
import { hitTest, inkToSvgMarkup, itemInLasso, shapeSvg, snapAngle, strokePath, translateItem } from '../../src/editor/ink';
import { hashPassword, newSalt, verifyPassword } from '../../src/lib/crypto';
import type { InkShape, InkStroke } from '../../src/types';

const stroke: InkStroke = {
  id: 'a',
  type: 'stroke',
  pen: 'fountain',
  color: '#123456',
  size: 4,
  points: Array.from({ length: 20 }, (_, i) => [10 + i * 5, 50, 0.5] as [number, number, number]),
};
const rect: InkShape = { id: 'r', type: 'shape', shape: 'rect', color: '#000', size: 2, x1: 100, y1: 100, x2: 200, y2: 160 };

describe('ink geometry', () => {
  it('produces a closed SVG outline for strokes', () => {
    const d = strokePath(stroke);
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect(inkToSvgMarkup([stroke, rect])).toContain('<rect');
  });

  it('renders a dot for single-point strokes', () => {
    expect(strokePath({ ...stroke, points: [[5, 5, 0.5]] })).toContain('a');
  });

  it('hit-tests strokes and shapes for the eraser', () => {
    expect(hitTest(stroke, 50, 52, 4)).toBe(true);
    expect(hitTest(stroke, 50, 90, 4)).toBe(false);
    expect(hitTest(rect, 100, 130, 3)).toBe(true); // on the left edge
    expect(hitTest(rect, 150, 130, 3)).toBe(false); // empty middle
    expect(hitTest({ ...rect, fill: '#f00' }, 150, 130, 3)).toBe(true);
  });

  it('selects items inside a lasso and translates them', () => {
    const poly: [number, number][] = [
      [0, 0],
      [300, 0],
      [300, 100],
      [0, 100],
    ];
    expect(itemInLasso(stroke, poly)).toBe(true);
    expect(itemInLasso(rect, poly)).toBe(false);
    const moved = translateItem(rect, 10, -5) as InkShape;
    expect([moved.x1, moved.y1, moved.x2, moved.y2]).toEqual([110, 95, 210, 155]);
  });

  it('draws arrows with a head and snaps near-horizontal lines', () => {
    expect(shapeSvg({ ...rect, shape: 'arrow' }).match(/M/g)!.length).toBe(2);
    const [, y] = snapAngle(0, 0, 100, 3);
    expect(Math.abs(y)).toBeLessThan(0.001);
  });
});

describe('local password hashing', () => {
  it('verifies the right password only', async () => {
    const salt = newSalt();
    const h = await hashPassword('secret123', salt);
    expect(await verifyPassword('secret123', salt, h)).toBe(true);
    expect(await verifyPassword('wrong', salt, h)).toBe(false);
  });
});
