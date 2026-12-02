import useSpacing from '@/common/hooks/use-spacing';
import { PAGE } from '@/pages/playground/utils/page';
import Delete from '@mui/icons-material/Delete';
import Box from '@mui/material/Box';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';

type BinProps = { over: boolean };

const Bin = ({ over }: BinProps) => {
  const { t } = useTranslation(PAGE);
  const { margin, padding } = useSpacing();

  return (
    <Box
      data-testid='bin'
      sx={(theme) => ({
        position: 'absolute',
        inset: `${margin}px`,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
        textAlign: 'center',
        borderRadius: `${padding}px`,
        backgroundColor: alpha(theme.palette.error.main, over ? 0.6 : 0.3),
        transition: 'background-color 0.15s',
      })}
    >
      <Delete fontSize='large' />
      <Typography variant='body1'>{t('delete')}</Typography>
    </Box>
  );
};

export default Bin;
