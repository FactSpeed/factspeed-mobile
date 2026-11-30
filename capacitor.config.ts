import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.factspeed.mobile',
  appName: 'FactSpeed',
  webDir: 'dist',
  backgroundColor: '#f3f5fa',
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    // FIX « Failed to fetch » : les requêtes partent par le NATIF
    // (aucun CORS depuis l'origine WebView) — Android + iOS.
    CapacitorHttp: {
      enabled: true,
    },
  },
}

export default config
