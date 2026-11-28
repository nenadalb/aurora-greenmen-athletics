import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves project sites from /<repo-name>/.
// If you rename the repository, change this value (and the favicon path in index.html) to match.
export default defineConfig({
  plugins: [react()],
  base: '/aurora-greenmen-athletics/',
});
