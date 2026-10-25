import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Serve static assets from www
app.use(express.static(path.join(__dirname, 'www')));

// Also serve tools and assets if needed
app.use('/tools', express.static(path.join(__dirname, 'tools')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// SPA fallback for all unhandled GET requests
app.use((req, res, next) => {
  if (req.method === 'GET') {
    res.sendFile(path.join(__dirname, 'www', 'index.html'));
  } else {
    next();
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Arrow Escape server listening on http://0.0.0.0:${PORT}`);
});
