import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.factspeed.mobile',
  appName: 'FactSpeed',
  webDir: 'dist',
  backgroundColor: '#0d1b3e',
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
}

export default config
