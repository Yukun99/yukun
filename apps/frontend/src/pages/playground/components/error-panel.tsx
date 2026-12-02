import useSpacing from '@/common/hooks/use-spacing';
import { PAGE } from '@/pages/playground/utils/page';
import Box from '@mui/material/Box';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const HIDE_MS = 3000;

type ErrorPanelProps = { trigger: number };

const ErrorPanel = ({ trigger }: ErrorPanelProps) => {
  const { t } = useTranslation(PAGE);
  const { margin, padding } = useSpacing();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (trigger === 0) return;
    const show = setTimeout(() => setShown(trigger), 0);
    const hide = setTimeout(() => setShown(0), HIDE_MS);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [trigger]);

  if (shown === 0) return null;

  return (
    <Box
      role='alert'
      data-testid='error-panel'
      sx={(theme) => ({
        position: 'fixed',
        bottom: margin * 2,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: theme.zIndex.modal + 1,
        px: `${padding}px`,
        py: `${padding / 2}px`,
        borderRadius: `${padding}px`,
        textAlign: 'center',
        color: theme.palette.error.contrastText,
        backgroundColor: alpha(theme.palette.error.main, 0.85),
        pointerEvents: 'none',
      })}
    >
      <Typography variant='body1'>{t('full')}</Typography>
    </Box>
  );
};

export default ErrorPanel;
