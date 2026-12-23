import { defineConfig } from '@revyl/verify';

export default defineConfig({
  targets: {
    web: {
      platform: 'web',
      app: {
        // A public HTTPS URL, such as a preview deployment. Verify finds or creates one Revyl web app for its origin
        // and prints the app's id the first time; to pin that app, add appId: '<the id Verify printed>'.
        url: 'https://rentcourt.pages.dev',
      },
      viewport: { width: 1280, height: 800 },
    },
  },
});
