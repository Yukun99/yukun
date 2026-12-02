import Section from '@/common/components/sections/section';
import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import useViewportSize from '@/common/hooks/use-viewport-size';
import Page from '@/pages/page';
import CatalogList from '@/pages/playground/components/catalog-list';
import DragGhost from '@/pages/playground/components/drag-ghost';
import Panel from '@/pages/playground/components/panel';
import useDrag from '@/pages/playground/use-drag';
import { type Item, NO_EDGES } from '@/pages/playground/utils/items';
import Box from '@mui/material/Box';
import { useCallback, useRef, useState } from 'react';

const Playground = () => {
  const isMobile = useIsMobile();
  const { margin } = useSpacing();
  const { height } = useViewportSize();
  const panel = useRef<HTMLDivElement>(null);
  const next = useRef(0);
  const [items, setItems] = useState<Item[]>([]);
  const onDrop = useCallback(
    (item: Omit<Item, 'id'>) => setItems((current) => [...current, { ...item, id: next.current++ }]),
    [],
  );
  const { drag, start } = useDrag(panel, onDrop);

  return (
    <Page>
      <Box sx={{ display: 'flex', height: height - margin * 2 }}>
        <Section variant='clear' sharp noPadding sx={{ flex: 1, minWidth: 0 }}>
          <Panel
            items={items}
            active={drag !== null}
            edges={drag?.edges ?? NO_EDGES}
            panelRef={panel}
          />
        </Section>
        <Section sx={{ width: isMobile ? 180 : '20%', flexShrink: 0 }}>
          <CatalogList onStart={start} />
        </Section>
      </Box>
      {drag && <DragGhost drag={drag} />}
    </Page>
  );
};

export default Playground;
