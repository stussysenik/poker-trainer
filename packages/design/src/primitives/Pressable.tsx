import React, { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { Pressable as RNPressable, type PressableProps } from 'react-native';

/**
 * Pressable, with the one platform behaviour React Native does not give us.
 *
 * On the web a `<div role="button">` is focusable but browsers do not synthesise
 * a click for Enter or Space, so a component that works with a mouse silently
 * fails with a keyboard. Rather than repeat a handler in twenty components, the
 * rule lives here: every interactive surface in the product is
 * keyboard-activatable by construction.
 */

interface KeyTarget {
  addEventListener(type: 'keydown', listener: (event: KeyboardEventLike) => void): void;
  removeEventListener(type: 'keydown', listener: (event: KeyboardEventLike) => void): void;
}

interface KeyboardEventLike {
  key: string;
  preventDefault: () => void;
  target: { closest?: (selector: string) => unknown } | null;
}

export function Pressable({ onPress, disabled, ...rest }: PressableProps) {
  const ref = useRef<React.ComponentRef<typeof RNPressable>>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || disabled || !onPress) return;
    const node = ref.current as unknown as KeyTarget | null;
    if (!node || typeof node.addEventListener !== 'function') return;

    const onKeyDown = (event: KeyboardEventLike) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      // Space inside a text input must stay a space.
      const target = event.target;
      if (target?.closest?.('input, textarea, [contenteditable="true"]')) return;
      event.preventDefault();
      (onPress as unknown as (event: unknown) => void)({ nativeEvent: {} });
    };

    node.addEventListener('keydown', onKeyDown);
    return () => node.removeEventListener('keydown', onKeyDown);
  }, [onPress, disabled]);

  return <RNPressable ref={ref} onPress={onPress} disabled={disabled} {...rest} />;
}
