import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '..');
const mobilePackage = JSON.parse(
  readFileSync(resolve(root, 'apps/mobile/package.json'), 'utf8'),
) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  expo?: unknown;
};
const appConfig = JSON.parse(
  readFileSync(resolve(root, 'apps/mobile/app.json'), 'utf8'),
) as {
  name?: string;
  slug?: string;
  scheme?: string;
  icon?: string;
  splash?: { image?: string };
  android?: { adaptiveIcon?: { foregroundImage?: string } };
  web?: { favicon?: string };
  plugins?: unknown[];
};
const expoPackage = JSON.parse(
  readFileSync(resolve(root, 'node_modules/expo/package.json'), 'utf8'),
) as { version: string };
const bundled = JSON.parse(
  readFileSync(resolve(root, 'node_modules/expo/bundledNativeModules.json'), 'utf8'),
) as Record<string, string>;

const dependencies = { ...mobilePackage.devDependencies, ...mobilePackage.dependencies };

/**
 * Expo Go only ships one SDK at a time. This test pins the app to the SDK the
 * installed Expo Go build expects, and catches config that points at assets
 * which are not in the repository (a bundle-time crash on every platform).
 */
describe('Expo Go compatibility', () => {
  it('targets Expo SDK 58, the SDK served by Expo Go 58', () => {
    expect(expoPackage.version).toMatch(/^58\./);
    expect(dependencies['expo']).toMatch(/^[~^]?58\./);
  });

  it('pins React Native, React and router to the SDK 58 bundled versions', () => {
    for (const name of [
      'expo-router',
      'expo-asset',
      'expo-constants',
      'expo-linking',
      'expo-splash-screen',
      'expo-status-bar',
      '@expo/metro-runtime',
      'react',
      'react-dom',
      'react-native',
      'react-native-safe-area-context',
      'react-native-screens',
      'react-native-web',
    ]) {
      const expected = bundled[name];
      expect(expected, `${name} is not part of SDK 58`).toBeDefined();
      expect(dependencies[name], `${name} missing from apps/mobile/package.json`).toBeDefined();
      expect(dependencies[name], `${name} drifted from SDK 58 (${expected})`).toBe(expected);
    }
  });

  it('pins the SDK-meta packages to the installed expo version', () => {
    // expo, babel-preset-expo, and @types/react ship outside bundledNativeModules.json
    // but must still match the SDK 58 release.
    const sdkMinor = expoPackage.version.replace(/\.\\d+$/, '');
    expect(sdkMinor).toMatch(/^58\./);
    for (const name of ['expo', 'babel-preset-expo']) {
      expect(dependencies[name], `${name} missing from apps/mobile/package.json`).toBeDefined();
      expect(dependencies[name], `${name} drifted from SDK ${sdkMinor}`).toBe(`~${sdkMinor}`);
    }
    expect(dependencies['@types/react']).toBe('~19.3.0');
  });

  it('keeps the Expo config in app.json, where SDK 58 reads it', () => {
    expect(mobilePackage.expo, 'package.json expo config is ignored while app.json exists').toBeUndefined();
    expect(appConfig.name).toBe('Poker Trainer');
    expect(appConfig.slug).toBe('poker-trainer');
    expect(appConfig.scheme).toBe('pokertrainer');
  });

  it('registers expo-router as an app config plugin', () => {
    expect(appConfig.plugins).toContain('expo-router');
  });

  it('points only at assets that exist', () => {
    const paths = [
      appConfig.icon,
      appConfig.splash?.image,
      appConfig.android?.adaptiveIcon?.foregroundImage,
      appConfig.web?.favicon,
    ].filter((path): path is string => typeof path === 'string');

    for (const path of paths) {
      expect(existsSync(resolve(root, 'apps/mobile', path)), `missing asset ${path}`).toBe(true);
    }
  });
});
