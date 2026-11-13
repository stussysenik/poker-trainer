import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LAYOUT } from '../tokens';
import { useTheme } from '../theme';
import { Text } from './Text';
import { IconButton } from './Button';

/**
 * Screen owns the frame: safe areas, one content axis, one header.
 * Screens never set their own horizontal padding, which is what keeps every
 * left edge in the product aligned to the same x.
 */

export interface ScreenProps {
  children: React.ReactNode;
  title?: string;
  /** Back affordance. Omit on root screens. */
  onBack?: () => void;
  backLabel?: string;
  /** Right side of the header: one primary action, at most. */
  action?: React.ReactNode;
  /** Scrolls the body. Off for table views that must not move under a gesture. */
  scroll?: boolean;
  /** Removes the frame for edge-to-edge surfaces such as the drill table. */
  bare?: boolean;
  footer?: React.ReactNode;
  /** Widen the content axis for two-column layouts on a laptop. */
  maxWidth?: number;
}

export function Screen({
  children,
  title,
  onBack,
  backLabel = 'back',
  action,
  scroll = true,
  bare,
  footer,
  maxWidth = LAYOUT.contentMaxWidth,
}: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const content = (
    <View
      style={{
        width: '100%',
        maxWidth,
        alignSelf: 'center',
        flex: scroll ? undefined : 1,
        paddingHorizontal: bare ? 0 : LAYOUT.gutter,
      }}
    >
      {children}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.canvas, paddingTop: insets.top }}>
      {title !== undefined || onBack || action ? (
        <View
          style={{
            width: '100%',
            maxWidth,
            alignSelf: 'center',
            paddingHorizontal: LAYOUT.gutter,
          }}
        >
          <View
            style={{
              minHeight: LAYOUT.headerHeight,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: theme.space[3],
            }}
          >
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.space[1] }}>
              {onBack ? (
                <IconButton glyph="arrowLeft" label={backLabel} onPress={onBack} style={{ marginLeft: -10 }} />
              ) : null}
              {title ? (
                <Text variant="footnote" tone="secondary" numberOfLines={1}>
                  {title}
                </Text>
              ) : null}
            </View>
            {action}
          </View>
        </View>
      ) : null}

      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingBottom: insets.bottom + theme.space[8],
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
        >
          {content}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{content}</View>
      )}

      {footer ? (
        <View
          style={{
            paddingBottom: insets.bottom + theme.space[4],
            paddingTop: theme.space[3],
            paddingHorizontal: LAYOUT.gutter,
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
            backgroundColor: theme.colors.canvas,
          }}
        >
          <View style={{ width: '100%', maxWidth, alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}
