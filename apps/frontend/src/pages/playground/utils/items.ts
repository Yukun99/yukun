import { BUTTON_SIZE } from '@/common/components/buttons/round-icon-button';
import { getColor, OPACITY, PURPLE } from '@/common/utils/palette';
import type { SvgIconComponent } from '@mui/icons-material';
import Extension from '@mui/icons-material/Extension';
import ViewAgenda from '@mui/icons-material/ViewAgenda';

export const TINT = getColor(PURPLE[0], OPACITY[20]);

export type Kind = 'section' | 'button';

export type SectionItem = {
  id: number;
  kind: 'section';
  x: number;
  y: number;
  w: number;
  h: number;
};

export type ButtonItem = { id: number; kind: 'button'; x: number; y: number; parent?: number };

export type Item = SectionItem | ButtonItem;

export type NewItem = Omit<SectionItem, 'id'> | Omit<ButtonItem, 'id'>;

export type Rect = { left: number; top: number; width: number; height: number };

export type Size = { width: number; height: number };

export const CATALOG: { kind: Kind; icon: SvgIconComponent }[] = [
  { kind: 'section', icon: ViewAgenda },
  { kind: 'button', icon: Extension },
];

export const buttonBox = (isMobile: boolean) => BUTTON_SIZE + (isMobile ? 12 : 16);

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

export const inside = (point: { x: number; y: number }, rect: Rect) =>
  point.x >= rect.left &&
  point.x <= rect.left + rect.width &&
  point.y >= rect.top &&
  point.y <= rect.top + rect.height;
