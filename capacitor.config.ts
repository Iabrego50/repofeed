import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.snapfinance.snacks',
  appName: 'Snap Snacks',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  ios: {
    contentInset: 'automatic',
    scrollEnabled: true,
    // Reduce rubber-band bounce that makes the WebView feel like a browser.
    allowsLinkPreview: false,
  },
  plugins: {
    CapacitorHttp: {
      enabled: false,
    },
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#F5F6F8',
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: '#F5F6F8',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
