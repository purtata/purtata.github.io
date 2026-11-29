import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://krzysztofpiotrowski.com',
  trailingSlash: 'always',                    // one URL per page: /de/, never /de
  build: { format: 'directory' },
});
