import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

function serveRootAssetsPlugin() {
  return {
    name: 'serve-root-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = req.url.split('?')[0];
        const exts = ['.obj', '.mtl', '.png', '.jpg', '.jpeg', '.rsInfo'];
        const hasAssetExt = exts.some(e => cleanUrl.endsWith(e));

        if (cleanUrl.startsWith('/assets/') || cleanUrl.startsWith('/factory/') || cleanUrl.startsWith('/textures/') || hasAssetExt) {
          // 1. Check direct path inside frontend directory
          let filePath = path.join(__dirname, cleanUrl);
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            if (cleanUrl.endsWith('.png')) res.setHeader('Content-Type', 'image/png');
            return res.end(fs.readFileSync(filePath));
          }
          // 2. Check inside public folder
          filePath = path.join(__dirname, 'public', cleanUrl);
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            if (cleanUrl.endsWith('.png')) res.setHeader('Content-Type', 'image/png');
            return res.end(fs.readFileSync(filePath));
          }
          // 3. Check inside ../src folder
          filePath = path.join(__dirname, '../src', cleanUrl);
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            if (cleanUrl.endsWith('.png')) res.setHeader('Content-Type', 'image/png');
            return res.end(fs.readFileSync(filePath));
          }
          // 4. Check if textures mapping redirected to /assets/factory/textures/ or /assets/textures/
          if (cleanUrl.startsWith('/textures/') || cleanUrl.includes('_diffuse.png')) {
            const fileName = path.basename(cleanUrl);
            filePath = path.join(__dirname, 'assets/factory/textures', fileName);
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              res.setHeader('Content-Type', 'image/png');
              return res.end(fs.readFileSync(filePath));
            }
            filePath = path.join(__dirname, '../src/textures', fileName);
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              res.setHeader('Content-Type', 'image/png');
              return res.end(fs.readFileSync(filePath));
            }
          }
        }
        
        if (cleanUrl.startsWith('/simulation/') || cleanUrl.endsWith('.html')) {
          let filePath = path.join(__dirname, cleanUrl);
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            res.setHeader('Content-Type', 'text/html');
            return res.end(fs.readFileSync(filePath));
          }
          filePath = path.join(__dirname, '..', cleanUrl);
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            res.setHeader('Content-Type', 'text/html');
            return res.end(fs.readFileSync(filePath));
          }
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), serveRootAssetsPlugin()],
  resolve: {
    alias: {
      '@assets': path.resolve(__dirname, '../src/assets'),
      '@factory': path.resolve(__dirname, '../src/factory'),
    }
  },
  server: {
    port: 3000,
    fs: {
      allow: ['..']
    },
    proxy: {
      '/api': 'http://localhost:8000',
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true
      }
    }
  }
})
