import Scroller from '@/common/components/scroller';
import useSpacing from '@/common/hooks/use-spacing';
import { CATALOG, type Kind } from '@/pages/playground/utils/items';
import { PAGE } from '@/pages/playground/utils/page';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import { type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';

type CatalogListProps = { onStart: (kind: Kind, e: PointerEvent) => void };

const CatalogList = ({ onStart }: CatalogListProps) => {
  const { t } = useTranslation(PAGE);
  const { padding } = useSpacing();

  return (
    <Scroller
      axis='y'
      thickness={padding}
      style={{ flex: 1, minHeight: 0, marginRight: `${-padding}px`, paddingRight: `${padding}px` }}
    >
      <List disablePadding>
        {CATALOG.map(({ kind, icon: Icon }) => (
          <ListItemButton
            key={kind}
            onPointerDown={(e) => onStart(kind, e)}
            sx={{ borderRadius: `${padding / 2}px`, touchAction: 'none', userSelect: 'none' }}
          >
            <ListItemIcon>
              <Icon />
            </ListItemIcon>
            <ListItemText primary={t(kind)} slotProps={{ primary: { variant: 'body1' } }} />
          </ListItemButton>
        ))}
      </List>
    </Scroller>
  );
};

export default CatalogList;
