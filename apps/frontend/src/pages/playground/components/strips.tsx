import { type Edges, TINT } from '@/pages/playground/utils/items';
import Box from '@mui/material/Box';

type StripsProps = { sides: Edges; thickness: number; inset: number | string; testId: string };

const Strips = ({ sides, thickness, inset, testId }: StripsProps) => (
  <Box
    data-testid={testId}
    sx={{
      position: 'absolute',
      inset,
      pointerEvents: 'none',
      boxSizing: 'border-box',
      border: `${thickness}px solid transparent`,
      borderLeftColor: sides.left ? TINT : undefined,
      borderTopColor: sides.top ? TINT : undefined,
      borderRightColor: sides.right ? TINT : undefined,
      borderBottomColor: sides.bottom ? TINT : undefined,
    }}
  />
);

export default Strips;
