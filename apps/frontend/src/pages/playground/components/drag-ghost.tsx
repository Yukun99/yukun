import RoundIconButton from '@/common/components/buttons/round-icon-button';
import Section from '@/common/components/sections/section';
import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import { type Drag } from '@/pages/playground/use-drag';
import { ringOf, TINT } from '@/pages/playground/utils/items';
import Extension from '@mui/icons-material/Extension';
import Box from '@mui/material/Box';
import Portal from '@mui/material/Portal';

type DragGhostProps = { drag: Drag };

const DragGhost = ({ drag }: DragGhostProps) => {
  const isMobile = useIsMobile();
  const { margin } = useSpacing();

  return (
    <Portal>
      <Box
        data-testid='drag-ghost'
        sx={(theme) => ({
          position: 'fixed',
          left: drag.x - drag.width / 2,
          top: drag.y - drag.height / 2,
          width: drag.width,
          height: drag.height,
          boxSizing: 'border-box',
          display: 'flex',
          pointerEvents: 'none',
          zIndex: theme.zIndex.modal + 1,
          border: `${ringOf(drag.kind, isMobile, margin)}px solid ${TINT}`,
        })}
      >
        {drag.kind === 'section' ? (
          <Section noMargin sx={{ flex: 1 }} />
        ) : (
          <RoundIconButton icon={Extension} style={{ margin: 0 }} />
        )}
      </Box>
    </Portal>
  );
};

export default DragGhost;
