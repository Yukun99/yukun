import { buttonBox, inset, inside, ringOf } from '@/pages/playground/utils/items';

const rect = { left: 100, top: 50, width: 400, height: 300 };

describe('inset', () => {
  it('should shrink the rect by the page margin on every side', () => {
    expect(inset(rect, 16)).toEqual({ left: 116, top: 66, width: 368, height: 268 });
  });

  it('should never go below zero', () => {
    expect(inset(rect, 200)).toEqual({ left: 300, top: 250, width: 0, height: 0 });
  });
});

describe('ringOf', () => {
  it('should give the margin around each kind', () => {
    expect(ringOf('section', false, 16)).toBe(16);
    expect(ringOf('button', false, 16)).toBe(8);
    expect(ringOf('button', true, 8)).toBe(6);
  });
});

describe('buttonBox', () => {
  it('should add the margin ring to the button', () => {
    expect(buttonBox(false)).toBe(91);
    expect(buttonBox(true)).toBe(87);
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
