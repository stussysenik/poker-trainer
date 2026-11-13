import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Glyphs are built from views, not an icon font.
 *
 * Four shapes cover the whole product (chevron, arrow, check, close, plus) and
 * drawing them from two bars means they inherit colour, weight and stroke from
 * the same tokens as the text. No icon package, no mismatched metrics, no
 * 3MB font download on first paint.
 */

export type GlyphName = 'chevronRight' | 'chevronLeft' | 'arrowLeft' | 'arrowRight' | 'check' | 'close' | 'plus';

export interface GlyphProps {
  name: GlyphName;
  size?: number;
  color?: string;
  /** 1.5pt reads as a hairline at small sizes, 2pt at large. */
  weight?: number;
  accessibilityElementsHidden?: boolean;
}

export function Glyph({ name, size = 16, color, weight }: GlyphProps) {
  const theme = useTheme();
  const stroke = color ?? theme.colors.text;
  const thickness = weight ?? Math.max(1.5, Math.round(size / 9));

  const bar = (rotation: string, length: number, offsetX: number, offsetY = 0): React.ReactElement => (
    <View
      style={{
        position: 'absolute',
        width: thickness,
        height: length,
        borderRadius: thickness,
        backgroundColor: stroke,
        transform: [{ translateX: offsetX }, { translateY: offsetY }, { rotate: rotation }],
      }}
    />
  );

  // A chevron is two half-length bars meeting at a point. The vertical offsets
  // are what make it read as `>` rather than a cross.
  const chevron = (direction: 'right' | 'left', length = size * 0.56): React.ReactElement => {
    const x = direction === 'right' ? size * 0.16 : -size * 0.16;
    const sign = direction === 'right' ? 1 : -1;
    return (
      <>
        {bar(sign * -45 + 'deg', length, x, -length * 0.3)}
        {bar(sign * 45 + 'deg', length, x, length * 0.3)}
      </>
    );
  };

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      {name === 'chevronRight' ? chevron('right') : null}
      {name === 'chevronLeft' ? chevron('left') : null}
      {name === 'close' ? (
        <>
          {bar('45deg', size, 0)}
          {bar('-45deg', size, 0)}
        </>
      ) : null}
      {name === 'plus' ? (
        <>
          <View style={{ position: 'absolute', width: size, height: thickness, borderRadius: thickness, backgroundColor: stroke }} />
          <View style={{ position: 'absolute', width: thickness, height: size, borderRadius: thickness, backgroundColor: stroke }} />
        </>
      ) : null}
      {name === 'check' ? (
        <>
          <View
            style={{
              position: 'absolute',
              width: thickness,
              height: size * 0.42,
              borderRadius: thickness,
              backgroundColor: stroke,
              transform: [{ translateX: -size * 0.1 }, { translateY: size * 0.1 }, { rotate: '-45deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: thickness,
              height: size * 0.78,
              borderRadius: thickness,
              backgroundColor: stroke,
              transform: [{ translateX: size * 0.18 }, { rotate: '45deg' }],
            }}
          />
        </>
      ) : null}
      {name === 'arrowLeft' || name === 'arrowRight' ? (
        <>
          <View style={{ position: 'absolute', width: size * 0.82, height: thickness, borderRadius: thickness, backgroundColor: stroke }} />
          <View
            style={{
              position: 'absolute',
              width: thickness,
              height: size * 0.34,
              borderRadius: thickness,
              backgroundColor: stroke,
              transform: [
                { translateX: name === 'arrowLeft' ? -size * 0.24 : size * 0.24 },
                { translateY: -size * 0.1 },
                { rotate: name === 'arrowLeft' ? '-45deg' : '45deg' },
              ],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: thickness,
              height: size * 0.34,
              borderRadius: thickness,
              backgroundColor: stroke,
              transform: [
                { translateX: name === 'arrowLeft' ? -size * 0.24 : size * 0.24 },
                { translateY: size * 0.1 },
                { rotate: name === 'arrowLeft' ? '45deg' : '-45deg' },
              ],
            }}
          />
        </>
      ) : null}
    </View>
  );
}
