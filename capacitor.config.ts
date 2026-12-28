import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.slate.pad',
  appName: 'Slate Practice Pad',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#182821',
    allowMixedContent: false,
  },
};

export default config;
