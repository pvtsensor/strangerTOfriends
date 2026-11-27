import { defineConfig } from 'vite';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MASTERPIECE_PATH = resolve(__dirname, 'assets', 'images', 'gallery-masterpiece.jpg');
const REPORT_PATH = resolve(__dirname, 'assets', 'data', 'activity-log.json');

function readReportFile() {
  try {
    if (fs.existsSync(REPORT_PATH)) {
      return JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
    }
  } catch {
    // Return default below
  }
  return {};
}

function writeReportFile(data) {
  fs.mkdirSync(dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function creatorAndAdminPlugin() {
  return {
    name: 'creator-puzzle-and-admin',
    configureServer(server) {
      server.middlewares.use('/__creator/puzzle-art', (req, res) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
            if (body.length > 18 * 1024 * 1024) {
              res.statusCode = 413;
              res.end(JSON.stringify({ error: 'Image too large' }));
              req.destroy();
            }
          });
          req.on('end', () => {
            try {
              const { dataUrl } = JSON.parse(body || '{}');
              const match = /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i.exec(dataUrl || '');
              if (!match) {
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'Invalid image payload' }));
                return;
              }
              const buffer = Buffer.from(match[2], 'base64');
              fs.mkdirSync(dirname(MASTERPIECE_PATH), { recursive: true });
              fs.writeFileSync(MASTERPIECE_PATH, buffer);
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        if (req.method === 'DELETE') {
          try {
            if (fs.existsSync(MASTERPIECE_PATH)) {
              fs.unlinkSync(MASTERPIECE_PATH);
            }
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }

        res.statusCode = 405;
        res.end();
      });

      server.middlewares.use('/__admin/progress', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method === 'GET') {
          res.end(JSON.stringify(readReportFile()));
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
            if (body.length > 1024 * 256) {
              res.statusCode = 413;
              res.end(JSON.stringify({ error: 'Payload too large' }));
              req.destroy();
            }
          });
          req.on('end', () => {
            try {
              const patch = JSON.parse(body || '{}');
              const current = readReportFile();
              const merged = {
                ...current,
                ...patch,
                updatedAt: new Date().toISOString(),
              };
              writeReportFile(merged);
              res.end(JSON.stringify({ ok: true, report: merged }));
            } catch (err) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        if (req.method === 'DELETE') {
          try {
            if (fs.existsSync(REPORT_PATH)) {
              fs.unlinkSync(REPORT_PATH);
            }
            res.end(JSON.stringify({ ok: true }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }

        res.statusCode = 405;
        res.end();
      });
    },
    closeBundle() {
      const distImgDir = resolve(__dirname, 'dist', 'assets', 'images');
      if (fs.existsSync(MASTERPIECE_PATH)) {
        fs.mkdirSync(distImgDir, { recursive: true });
        fs.copyFileSync(MASTERPIECE_PATH, join(distImgDir, 'gallery-masterpiece.jpg'));
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [creatorAndAdminPlugin()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        garden: resolve(__dirname, 'garden.html'),
        gallery: resolve(__dirname, 'gallery.html'),
        compliments: resolve(__dirname, 'compliments.html'),
        letter: resolve(__dirname, 'letter.html'),
        admin: resolve(__dirname, 'admin.html'),
      },
    },
  },
});
