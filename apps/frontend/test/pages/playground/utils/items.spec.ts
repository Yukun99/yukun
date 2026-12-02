import { edgesOf, inset, inside, NO_EDGES, place, ringOf, sizeOf } from '@/pages/playground/utils/items';

const rect = { left: 100, top: 50, width: 400, height: 300 };
const size = { width: 100, height: 100 };

describe('place', () => {
  it('should centre the item on the pointer as a fraction of the free space', () => {
    expect(place({ x: 300, y: 200 }, rect, size)).toEqual({ x: 0.5, y: 0.5 });
  });

  it('should clamp the item inside the panel', () => {
    expect(place({ x: 100, y: 50 }, rect, size)).toEqual({ x: 0, y: 0 });
    expect(place({ x: 500, y: 350 }, rect, size)).toEqual({ x: 1, y: 1 });
  });

  it('should pin an item larger than the panel to the start', () => {
    expect(place({ x: 300, y: 200 }, rect, { width: 500, height: 400 })).toEqual({ x: 0, y: 0 });
  });
});

describe('inset', () => {
  it('should shrink the rect by the page margin on every side', () => {
    expect(inset(rect, 16)).toEqual({ left: 116, top: 66, width: 368, height: 268 });
  });

  it('should never go below zero', () => {
    expect(inset(rect, 200)).toEqual({ left: 300, top: 250, width: 0, height: 0 });
  });
});

describe('edgesOf', () => {
  it('should flag the page margins the footprint overlaps', () => {
    expect(edgesOf({ x: 160, y: 200 }, size, rect, 16)).toEqual({ ...NO_EDGES, left: true });
    expect(edgesOf({ x: 440, y: 290 }, size, rect, 16)).toEqual({
      ...NO_EDGES,
      right: true,
      bottom: true,
    });
  });

  it('should flag nothing well inside or fully outside the panel', () => {
    expect(edgesOf({ x: 300, y: 200 }, size, rect, 16)).toEqual(NO_EDGES);
    expect(edgesOf({ x: 600, y: 200 }, size, rect, 16)).toEqual(NO_EDGES);
  });
});

describe('ringOf', () => {
  it('should give the margin around each kind', () => {
    expect(ringOf('section', false, 16)).toBe(16);
    expect(ringOf('button', false, 16)).toBe(8);
    expect(ringOf('button', true, 8)).toBe(6);
  });
});

describe('sizeOf', () => {
  it('should size a section as half the panel plus its margin', () => {
    expect(sizeOf('section', rect, false, 16)).toEqual({ width: 232, height: 182 });
  });

  it('should size a button with its margin', () => {
    expect(sizeOf('button', rect, false, 16)).toEqual({ width: 91, height: 91 });
    expect(sizeOf('button', rect, true, 8)).toEqual({ width: 87, height: 87 });
  });
});

describe('inside', () => {
  it('should include the edges of the rect', () => {
    expect(inside({ x: 100, y: 50 }, rect)).toBe(true);
    expect(inside({ x: 500, y: 350 }, rect)).toBe(true);
  });

  it('should reject points outside the rect', () => {
    expect(inside({ x: 99, y: 200 }, rect)).toBe(false);
    expect(inside({ x: 300, y: 351 }, rect)).toBe(false);
  });
});
