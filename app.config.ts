import type { ExpoConfig } from 'expo/config';

import pkg from './package.json';

function toVersionCode(version: string): number {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  return major * 10000 + minor * 100 + patch;
}

const CONFIG: ExpoConfig = {
  name: '昱昇記帳本',
  slug: 'expense-tracker',
  version: pkg.version,
  orientation: 'portrait',
  platforms: ['android'],
  icon: './assets/images/icon.png',
  scheme: 'expense-tracker',
  userInterfaceStyle: 'automatic',
  android: {
    package: 'yusheng.dev.expensetracker',
    versionCode: toVersionCode(pkg.version),
    adaptiveIcon: {
      backgroundColor: '#9B7EDE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-sharing',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#9B7EDE',
        image: './assets/images/splash-icon.png',
        imageWidth: 160,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default CONFIG;
