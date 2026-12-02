import RoundIconButton from '@/common/components/buttons/round-icon-button';
import Section from '@/common/components/sections/section';
import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import { buttonBox, type Edges, type Item, TINT } from '@/pages/playground/utils/items';
import { PAGE } from '@/pages/playground/utils/page';
import Extension from '@mui/icons-material/Extension';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { type RefObject } from 'react';
import { useTranslation } from 'react-i18next';

type PanelProps = {
  items: Item[];
  active: boolean;
  edges: Edges;
  panelRef: RefObject<HTMLDivElement | null>;
};

const Panel = ({ items, active, edges, panelRef }: PanelProps) => {
  const { t } = useTranslation(PAGE);
  const isMobile = useIsMobile();
  const { margin } = useSpacing();
  const box = buttonBox(isMobile);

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
      <Box
        data-testid='page-margin'
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          border: `${margin}px solid transparent`,
          borderLeftColor: edges.left ? TINT : undefined,
          borderTopColor: edges.top ? TINT : undefined,
          borderRightColor: edges.right ? TINT : undefined,
          borderBottomColor: edges.bottom ? TINT : undefined,
        }}
      />
      <Box data-testid='page' sx={{ position: 'absolute', inset: `${margin}px` }}>
        {items.map((item) =>
          item.kind === 'section' ? (
          <Section
            key={item.id}
            sx={{
              position: 'absolute',
              width: '50%',
              height: '50%',
              left: `calc((50% - ${margin * 2}px) * ${item.x})`,
              top: `calc((50% - ${margin * 2}px) * ${item.y})`,
            }}
          />
        ) : (
          <Box
            key={item.id}
            sx={{
              position: 'absolute',
              left: `calc((100% - ${box}px) * ${item.x})`,
              top: `calc((100% - ${box}px) * ${item.y})`,
            }}
          >
            <RoundIconButton icon={Extension} />
          </Box>
          ),
        )}
      </Box>
    </Box>
  );
};

export default Panel;
