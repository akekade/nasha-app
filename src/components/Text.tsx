import { Text as RNText, type TextProps } from 'react-native';

import { fontSize, useColors, type ColorName } from '@/theme';

type Variant = 'title' | 'heading' | 'subheading' | 'body' | 'caption' | 'label';

const VARIANTS: Record<
  Variant,
  { fontSize: number; fontWeight: '400' | '500' | '600' | '700'; lineHeight: number }
> = {
  title: { fontSize: fontSize.xxl, fontWeight: '700', lineHeight: 34 },
  heading: { fontSize: fontSize.xl, fontWeight: '700', lineHeight: 28 },
  subheading: { fontSize: fontSize.lg, fontWeight: '600', lineHeight: 24 },
  body: { fontSize: fontSize.md, fontWeight: '400', lineHeight: 22 },
  caption: { fontSize: fontSize.sm, fontWeight: '400', lineHeight: 19 },
  label: { fontSize: fontSize.xs, fontWeight: '600', lineHeight: 16 },
};

export type AppTextProps = TextProps & { variant?: Variant; color?: ColorName };

export function Text({ variant = 'body', color = 'text', style, ...rest }: AppTextProps) {
  const colors = useColors();
  return (
    <RNText
      style={[
        VARIANTS[variant],
        { color: colors[color] },
        variant === 'label' && { textTransform: 'uppercase', letterSpacing: 0.6 },
        style,
      ]}
      {...rest}
    />
  );
}
