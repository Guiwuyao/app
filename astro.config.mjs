import { defineConfig } from 'astro/config';

export default defineConfig({
  base: (process.env.TOOLBOX_BASE || '/app/').replace(/\/?$/, '/'),
  output: 'static',
  devToolbar: { enabled: false },
  vite: {
    server: {
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/{backup,memory,temp,trash}/**'],
      },
    },
  },
});
