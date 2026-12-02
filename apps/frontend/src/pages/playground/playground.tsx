import Section from '@/common/components/sections/section';
import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import useViewportSize from '@/common/hooks/use-viewport-size';
import Page from '@/pages/page';
import Bin from '@/pages/playground/components/bin';
import CatalogList from '@/pages/playground/components/catalog-list';
import DragGhost from '@/pages/playground/components/drag-ghost';
import ErrorPanel from '@/pages/playground/components/error-panel';
import Panel from '@/pages/playground/components/panel';
import useDrag from '@/pages/playground/use-drag';
import usePageSize from '@/pages/playground/use-page-size';
import { buttonBox, type Item } from '@/pages/playground/utils/items';
import { type Ctx, normalize, NO_CAUSES } from '@/pages/playground/utils/layout';
import Box from '@mui/material/Box';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const Playground = () => {
  const isMobile = useIsMobile();
  const { margin, padding } = useSpacing();
  const { height } = useViewportSize();
  const panel = useRef<HTMLDivElement>(null);
  const bin = useRef<HTMLDivElement>(null);
  const [raw, setRaw] = useState<Item[]>([]);
  const [fails, setFails] = useState(0);
  const page = usePageSize(panel, margin);
  const box = buttonBox(isMobile);
  const ctx = useMemo<Ctx>(() => ({ page, margin, padding, box }), [page, margin, padding, box]);
  const items = useMemo(() => normalize(ctx, raw), [ctx, raw]);

  useEffect(() => {
    if (items !== raw) setRaw(items);
  }, [items, raw]);

  const onFail = useCallback(() => setFails((n) => n + 1), []);
  const handlers = useMemo(() => ({ onCommit: setRaw, onFail }), [onFail]);
  const { drag, start } = useDrag({ panel, bin }, items, handlers);
  const hidden = drag
    ? [...(drag.id === undefined ? [] : [drag.id]), ...drag.kids.map((k) => k.id)]
    : [];

  return (
    <Page>
      <Box sx={{ display: 'flex', height: height - margin * 2 }}>
        <Section variant='clear' sharp noPadding sx={{ flex: 1, minWidth: 0 }}>
          <Panel
            items={items}
            active={drag !== null}
            causes={drag?.causes ?? NO_CAUSES}
            panelRef={panel}
            onStart={start}
            hidden={hidden}
          />
        </Section>
        <Box
          ref={bin}
          sx={{
            position: 'relative',
            display: 'flex',
            width: isMobile ? 180 : '20%',
            flexShrink: 0,
          }}
        >
          <Section sx={{ flex: 1, minWidth: 0 }}>
            <CatalogList onStart={start} />
          </Section>
          {drag && <Bin over={drag.over} />}
        </Box>
      </Box>
      {drag && <DragGhost drag={drag} />}
      <ErrorPanel trigger={fails} />
    </Page>
  );
};

export default Playground;
