import React, { forwardRef } from 'react';
import { View, type ViewProps, type ViewStyle } from 'react-native';
import { RADII, type RadiusKey, type SpaceStep } from '../tokens';
import { useTheme } from '../theme';

/**
 * Box is the layout primitive: token steps in, a style array out.
 *
 * Spacing props take steps from the 4pt scale (5 === 16pt), never pixels.
 * This is Tachyons' idea — a small closed vocabulary that composes — expressed
 * in React Native props so it is typed, documented and impossible to fat-finger.
 */

export type BgTone = 'transparent' | 'canvas' | 'surface' | 'sunken' | 'inverse';
export type Align = 'start' | 'center' | 'end' | 'stretch';
export type Justify = 'start' | 'center' | 'end' | 'between';

export interface BoxProps extends ViewProps {
  p?: SpaceStep;
  px?: SpaceStep;
  py?: SpaceStep;
  pt?: SpaceStep;
  pb?: SpaceStep;
  pl?: SpaceStep;
  pr?: SpaceStep;
  m?: SpaceStep;
  mt?: SpaceStep;
  mb?: SpaceStep;
  gap?: SpaceStep;
  row?: boolean;
  wrap?: boolean;
  align?: Align;
  justify?: Justify;
  bg?: BgTone;
  radius?: RadiusKey;
  border?: boolean;
  borderTone?: 'border' | 'strong';
  flex?: number;
  w?: ViewStyle['width'];
  h?: ViewStyle['height'];
}

const alignMap: Record<Align, ViewStyle['alignItems']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
};

const justifyMap: Record<Justify, ViewStyle['justifyContent']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
};

export const Box = forwardRef<React.ComponentRef<typeof View>, BoxProps>(function Box(
  {
    p,
    px,
    py,
    pt,
    pb,
    pl,
    pr,
    m,
    mt,
    mb,
    gap,
    row,
    wrap,
    align,
    justify,
    bg = 'transparent',
    radius,
    border,
    borderTone = 'border',
    flex,
    w,
    h,
    style,
    children,
    ...rest
  },
  ref,
) {
  const theme = useTheme();
  const s = theme.space;
  const c = theme.colors;

  const background: Record<BgTone, string | undefined> = {
    transparent: undefined,
    canvas: c.canvas,
    surface: c.surface,
    sunken: c.surfaceSunken,
    inverse: c.surfaceInverse,
  };

  const computed: ViewStyle = {
    flexDirection: row ? 'row' : 'column',
    flexWrap: wrap ? 'wrap' : undefined,
    gap: gap === undefined ? undefined : s[gap],
    alignItems: align ? alignMap[align] : undefined,
    justifyContent: justify ? justifyMap[justify] : undefined,
    padding: p === undefined ? undefined : s[p],
    paddingHorizontal: px === undefined ? undefined : s[px],
    paddingVertical: py === undefined ? undefined : s[py],
    paddingTop: pt === undefined ? undefined : s[pt],
    paddingBottom: pb === undefined ? undefined : s[pb],
    paddingLeft: pl === undefined ? undefined : s[pl],
    paddingRight: pr === undefined ? undefined : s[pr],
    margin: m === undefined ? undefined : s[m],
    marginTop: mt === undefined ? undefined : s[mt],
    marginBottom: mb === undefined ? undefined : s[mb],
    backgroundColor: background[bg],
    borderRadius: radius ? RADII[radius] : undefined,
    borderWidth: border ? 1 : undefined,
    borderColor: border ? (borderTone === 'strong' ? c.borderStrong : c.border) : undefined,
    flex,
    width: w,
    height: h,
  };

  return (
    <View ref={ref} {...rest} style={[computed, style]}>
      {children}
    </View>
  );
});

/** Vertical stack. The default container for a screen's content. */
export function Stack(props: Omit<BoxProps, 'row'>) {
  return <Box {...props} />;
}

/** Horizontal group that falls back to a wrap on narrow screens. */
export function Inline(props: Omit<BoxProps, 'row'>) {
  return <Box row {...props} />;
}
