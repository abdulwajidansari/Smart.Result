import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function collectDistFiles(dir: string, rootDir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectDistFiles(fullPath, rootDir));
    } else if (entry.isFile()) {
      const rel = '/' + path.relative(rootDir, fullPath).replace(/\\/g, '/');
      if (rel !== '/sw.js') {
        results.push(rel);
      }
    }
  }
  return results;
}

function offlineServiceWorkerPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'offline-service-worker',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const assets = Array.from(new Set(['/', ...collectDistFiles(outDir, outDir)])).sort();
      const hash = crypto.createHash('sha256');
      for (const asset of assets) {
        hash.update(asset);
        if (asset !== '/') {
          const filePath = path.join(outDir, asset.slice(1));
          if (fs.existsSync(filePath)) {
            hash.update(fs.readFileSync(filePath));
          }
        }
      }
      const version = hash.digest('hex').slice(0, 12);

      const template = fs.readFileSync(swPath, 'utf-8');
      const rendered = template
        .replace(
          "const CACHE_NAME = 'smartresult-offline-dev';",
          `const CACHE_NAME = 'smartresult-offline-${version}';`
        )
        .replace(
          /\/\* __PRECACHE_START__ \*\/[\s\S]*?\/\* __PRECACHE_END__ \*\//,
          JSON.stringify(assets, null, 2)
        );
      fs.writeFileSync(swPath, rendered, 'utf-8');
    },
  };
}

export default defineConfig({
  plugins: [react(), offlineServiceWorkerPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
