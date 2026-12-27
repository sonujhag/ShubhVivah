import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.shubhvivah.app',
  appName: 'ShubhVivah',
  webDir: 'dist/shubhvivah/browser',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#4c0519',
    },
  },
};

export default config;
