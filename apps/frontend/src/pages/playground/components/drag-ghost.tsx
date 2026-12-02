import RoundIconButton from '@/common/components/buttons/round-icon-button';
import Section from '@/common/components/sections/section';
import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import Strips from '@/pages/playground/components/strips';
import { type Drag } from '@/pages/playground/use-drag';
import { buttonBox, ringOf, TINT } from '@/pages/playground/utils/items';
import Extension from '@mui/icons-material/Extension';
import Box from '@mui/material/Box';
import Portal from '@mui/material/Portal';
import { alpha } from '@mui/material/styles';

type DragGhostProps = { drag: Drag };

const DragGhost = ({ drag }: DragGhostProps) => {
  const isMobile = useIsMobile();
  const { margin, padding } = useSpacing();
  const ring = ringOf(drag.kind, isMobile, margin);
  const kidRing = ringOf('button', isMobile, margin);
  const box = buttonBox(isMobile);
  const paddings =
    drag.kind === 'section' ? drag.causes.paddings.filter((p) => p.id === drag.own) : [];

  return (
    <Portal>
      <Box
        data-testid='drag-ghost'
        sx={(theme) => ({
          position: 'fixed',
          left: drag.rect.left,
          top: drag.rect.top,
          width: drag.rect.width,
          height: drag.rect.height,
          boxSizing: 'border-box',
          display: 'flex',
          pointerEvents: 'none',
          zIndex: theme.zIndex.modal + 1,
          border: `${ring}px solid ${drag.ok ? TINT : alpha(theme.palette.error.main, 0.5)}`,
        })}
      >
        {drag.kind === 'section' ? (
          <Section noMargin sx={{ flex: 1 }} />
        ) : (
          <RoundIconButton icon={Extension} style={{ margin: 0 }} />
        )}
        {paddings.map((strip, i) => (
          <Strips
            key={i}
            testId='padding-strip'
            sides={strip.sides}
            thickness={padding}
            inset={0}
          />
        ))}
        {drag.kids.map((kid) => (
          <Box
            key={kid.id}
            data-testid='ghost-kid'
            sx={{
              position: 'absolute',
              left: kid.rect.left - drag.rect.left - ring,
              top: kid.rect.top - drag.rect.top - ring,
              width: box,
              height: box,
              display: 'flex',
            }}
          >
            <RoundIconButton icon={Extension} />
            {drag.causes.rings.includes(kid.id) && (
              <Box
                data-testid='ring'
                sx={{ position: 'absolute', inset: 0, border: `${kidRing}px solid ${TINT}` }}
              />
            )}
          </Box>
        ))}
      </Box>
    </Portal>
  );
};

export default DragGhost;
