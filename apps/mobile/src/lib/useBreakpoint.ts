import { useWindowDimensions } from 'react-native';

/**
 * One breakpoint, because this product has one responsive decision to make:
 * a single column on a phone, two columns when there is room to breathe.
 * Adding a grid system here would be architecture the product does not need.
 */
export function useBreakpoint(): { wide: boolean; width: number } {
  const { width } = useWindowDimensions();
  return { wide: width >= 900, width };
}
