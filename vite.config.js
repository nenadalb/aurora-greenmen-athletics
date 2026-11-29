import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const BASE = '/aurora-greenmen-athletics/';

// data.json sits next to the code. This copies it into the built site so the app can load it,
// and serves it the same way while running locally.
const shipData = () => ({
  name: 'ship-data',
  configureServer(server) {
    server.middlewares.use(`${BASE}data/data.json`, (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(fs.readFileSync('data.json'));
    });
  },
  closeBundle() {
    fs.mkdirSync('dist/data', { recursive: true });
    fs.copyFileSync('data.json', 'dist/data/data.json');
  },
});

// GitHub Pages serves project sites from /<repo-name>/. If you rename the repository, change BASE.
export default defineConfig({
  plugins: [react(), shipData()],
  base: BASE,
});
