import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bizleerav.gioplanner',
  appName: 'Gio Planner',
  webDir: 'dist',
  android: {
    backgroundColor: '#FAF5F0',
    allowMixedContent: false,
  },
};

export default config;

