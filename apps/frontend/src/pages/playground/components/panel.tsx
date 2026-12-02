import RoundIconButton from '@/common/components/buttons/round-icon-button';
import Section from '@/common/components/sections/section';
import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import Strips from '@/pages/playground/components/strips';
import {
  buttonBox,
  type ButtonItem,
  type Item,
  type Kind,
  ringOf,
  type SectionItem,
  TINT,
} from '@/pages/playground/utils/items';
import { type Causes } from '@/pages/playground/utils/layout';
import { PAGE } from '@/pages/playground/utils/page';
import Extension from '@mui/icons-material/Extension';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { type PointerEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';

type PanelProps = {
  items: Item[];
  active: boolean;
  causes: Causes;
  panelRef: RefObject<HTMLDivElement | null>;
  onStart: (kind: Kind, e: PointerEvent, id: number) => void;
  hidden?: number[];
};

const Panel = ({ items, active, causes, panelRef, onStart, hidden = [] }: PanelProps) => {
  const { t } = useTranslation(PAGE);
  const isMobile = useIsMobile();
  const { margin, padding } = useSpacing();
  const box = buttonBox(isMobile);
  const ring = ringOf('button', isMobile, margin);
  const sections = items.filter((it): it is SectionItem => it.kind === 'section');
  const buttons = items.filter((it): it is ButtonItem => it.kind === 'button');
  const sectionOf = (id: number) => sections.find((s) => s.id === id);
  const shownOf = (id: number) => (hidden.includes(id) ? undefined : sectionOf(id));

  const place = (item: ButtonItem) => {
    const parent = item.parent === undefined ? undefined : sectionOf(item.parent);
    if (!parent) {
      return {
        left: `calc((100% - ${box}px) * ${item.x})`,
        top: `calc((100% - ${box}px) * ${item.y})`,
      };
    }
    const k = margin + padding;
    return {
      left: `calc(${(parent.x + parent.w * item.x) * 100}% + ${k * (1 - 2 * item.x) - box * item.x}px)`,
      top: `calc(${(parent.y + parent.h * item.y) * 100}% + ${k * (1 - 2 * item.y) - box * item.y}px)`,
    };
  };

  return (
    <Box
      ref={panelRef}
      data-testid='panel'
      sx={{
        position: 'relative',
        overflow: 'hidden',
        width: '100%',
        height: '100%',
        outline: '2px solid',
        outlineOffset: -2,
        outlineColor: active ? 'primary.main' : 'transparent',
      }}
    >
      {items.length === 0 && (
        <Typography
          variant='body1'
          sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}
        >
          {t('empty')}
        </Typography>
      )}
      <Strips testId='page-margin' sides={causes.page} thickness={margin} inset={0} />
      <Box data-testid='page' sx={{ position: 'absolute', inset: `${margin}px` }}>
        {sections.map((item) => (
          <Box
            key={item.id}
            data-testid='section'
            onPointerDown={(e) => onStart('section', e, item.id)}
            sx={{
              position: 'absolute',
              display: 'flex',
              touchAction: 'none',
              userSelect: 'none',
              cursor: 'grab',
              left: `${item.x * 100}%`,
              top: `${item.y * 100}%`,
              width: `${item.w * 100}%`,
              height: `${item.h * 100}%`,
              visibility: hidden.includes(item.id) ? 'hidden' : undefined,
            }}
          >
            <Section sx={{ flex: 1 }} />
          </Box>
        ))}
        {causes.margins.map((strip, i) => {
          const section = shownOf(strip.id);
          return (
            section && (
              <Box
                key={`margin-${i}`}
                sx={{
                  position: 'absolute',
                  pointerEvents: 'none',
                  left: `${section.x * 100}%`,
                  top: `${section.y * 100}%`,
                  width: `${section.w * 100}%`,
                  height: `${section.h * 100}%`,
                }}
              >
                <Strips testId='margin-strip' sides={strip.sides} thickness={margin} inset={0} />
              </Box>
            )
          );
        })}
        {causes.paddings.map((strip, i) => {
          const section = shownOf(strip.id);
          return (
            section && (
              <Box
                key={`padding-${i}`}
                sx={{
                  position: 'absolute',
                  pointerEvents: 'none',
                  left: `${section.x * 100}%`,
                  top: `${section.y * 100}%`,
                  width: `${section.w * 100}%`,
                  height: `${section.h * 100}%`,
                }}
              >
                <Strips
                  testId='padding-strip'
                  sides={strip.sides}
                  thickness={padding}
                  inset={`${margin}px`}
                />
              </Box>
            )
          );
        })}
        {buttons.map((item) => (
          <Box
            key={item.id}
            onPointerDown={(e) => onStart('button', e, item.id)}
            sx={{
              position: 'absolute',
              display: 'flex',
              touchAction: 'none',
              userSelect: 'none',
              cursor: 'grab',
              width: box,
              height: box,
              visibility: hidden.includes(item.id) ? 'hidden' : undefined,
              ...place(item),
            }}
          >
            <RoundIconButton icon={Extension} />
          </Box>
        ))}
        {[...new Set(causes.rings)].map((id) => {
          const item = hidden.includes(id) ? undefined : buttons.find((b) => b.id === id);
          return (
            item && (
              <Box
                key={`ring-${id}`}
                data-testid='ring'
                sx={{
                  position: 'absolute',
                  pointerEvents: 'none',
                  boxSizing: 'border-box',
                  width: box,
                  height: box,
                  border: `${ring}px solid ${TINT}`,
                  ...place(item),
                }}
              />
            )
          );
        })}
      </Box>
    </Box>
  );
};

export default Panel;
