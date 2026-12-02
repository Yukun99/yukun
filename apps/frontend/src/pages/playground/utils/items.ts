import { BUTTON_SIZE } from '@/common/components/buttons/round-icon-button';
import { getColor, OPACITY, PURPLE } from '@/common/utils/palette';
import type { SvgIconComponent } from '@mui/icons-material';
import Extension from '@mui/icons-material/Extension';
import ViewAgenda from '@mui/icons-material/ViewAgenda';

export const TINT = getColor(PURPLE[0], OPACITY[20]);

export type Kind ='section' | 'button';

export type Item = { id: number; kind: Kind; x: number; y: number };

export type Rect = { left: number; top: number; width: number; height: number };

export type Size = { width: number; height: number };

export const CATALOG: { kind: Kind; icon: SvgIconComponent }[] = [
  { kind: 'section', icon: ViewAgenda },
  { kind: 'button', icon: Extension },
];

export const buttonBox = (isMobile: boolean) => BUTTON_SIZE + (isMobile ? 12 : 16);

export const sizeOf = (kind: Kind, rect: Rect, isMobile: boolean, margin: number): Size =>
  kind === 'section'
    ? { width: rect.width / 2 + margin * 2, height: rect.height / 2 + margin * 2 }
    : { width: buttonBox(isMobile), height: buttonBox(isMobile) };

export const inset = (rect: Rect, by: number): Rect => ({
  left: rect.left + by,
  top: rect.top + by,
  width: Math.max(0, rect.width - by * 2),
  height: Math.max(0, rect.height - by * 2),
});

export const ringOf = (kind: Kind, isMobile: boolean, margin: number) =>
  kind === 'section' ? margin : (buttonBox(isMobile) - BUTTON_SIZE) / 2;

export type Edges = { left: boolean; top: boolean; right: boolean; bottom: boolean };

export const NO_EDGES: Edges = { left: false, top: false, right: false, bottom: false };

export const edgesOf = (
  point: { x: number; y: number },
  size: Size,
  rect: Rect,
  by: number,
): Edges => {
  const left = point.x - size.width / 2;
  const top = point.y - size.height / 2;
  const right = left + size.width;
  const bottom = top + size.height;
  const endX = rect.left + rect.width;
  const endY = rect.top + rect.height;
  if (right <= rect.left || left >= endX || bottom <= rect.top || top >= endY) return NO_EDGES;
  return {
    left: left < rect.left + by,
    top: top < rect.top + by,
    right: right > endX - by,
    bottom: bottom > endY - by,
  };
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export const place = (point: { x: number; y: number }, rect: Rect, size: Size) => {
  const freeWidth = rect.width - size.width;
  const freeHeight = rect.height - size.height;
  const left = point.x - rect.left - size.width / 2;
  const top = point.y - rect.top - size.height / 2;
  return {
    x: freeWidth > 0 ? clamp(left / freeWidth) : 0,
    y: freeHeight > 0 ? clamp(top / freeHeight) : 0,
  };
};

export const inside = (point: { x: number; y: number }, rect: Rect) =>
  point.x >= rect.left &&
  point.x <= rect.left + rect.width &&
  point.y >= rect.top &&
  point.y <= rect.top + rect.height;
