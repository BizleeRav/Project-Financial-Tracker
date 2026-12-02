import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bizleerav.moneta',
  appName: 'Moneta',
  webDir: 'dist',
  android: {
    backgroundColor: '#F6F7F4',
    allowMixedContent: false,
  },
};

export default config;
