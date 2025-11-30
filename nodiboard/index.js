// index.js
require('dotenv').config();
const express = require('express');
const path = require('path');
const knex = require('./db');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'change_me';
const PINCODE_API_URL = process.env.PINCODE_API_URL || 'https://api.postalpincode.in/pincode/'; // example
const PINCODE_CACHE_TTL_MS = Number(process.env.PINCODE_CACHE_TTL_MS || 24 * 3600 * 1000); // 24h

// Helper: check admin key
function requireAdmin(req, res, next) {
  const key = req.get('x-admin-key') || req.body.adminKey || req.query.adminKey;
  if (key && key === ADMIN_KEY) return next();
  return res.status(401).json({ error: 'unauthorized' });
}

// Create an announcement (status pending)
app.post('/announce', async (req, res) => {
  try {
    const { title, body, ward, language, photo_url } = req.body;
    if (!title || !body) return res.status(400).json({ error: 'title and body required' });

    const [id] = await knex('announcements').insert({
      title, body, ward, language: language || 'en', photo_url
    });

    const record = await knex('announcements').where({ id }).first();
    res.status(201).json(record);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// List announcements, only approved by default
app.get('/announces', async (req, res) => {
  try {
    const { ward, language, status } = req.query;
    let q = knex('announcements').select('*').orderBy('created_at', 'desc');
    if (ward) q = q.where('ward', ward);
    if (language) q = q.where('language', language);
    if (status) q = q.where('status', status);
    else q = q.where('status', 'approved'); // default: only approved

    const rows = await q.limit(100);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// Admin: approve announcement
app.post('/admin/approve/:id', requireAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    await knex('announcements').where({ id }).update({ status: 'approved' });
    const row = await knex('announcements').where({ id }).first();
    res.json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// Report an issue
app.post('/report', async (req, res) => {
  try {
    const { location, description } = req.body;
    if (!description) return res.status(400).json({ error: 'description required' });
    const [id] = await knex('reports').insert({ location, description });
    const row = await knex('reports').where({ id }).first();
    res.status(201).json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// Pincode lookup (no caching)
app.get('/pincode/:pincode', async (req, res) => {
  try {
    const pincode = req.params.pincode;
    if (!/^\d{6}$/.test(pincode)) {
      return res.status(400).json({ error: 'invalid pincode' });
    }

    const apiUrl = (process.env.PINCODE_API_URL || 'https://api.postalpincode.in/pincode/') + pincode;
    const r = await fetch(apiUrl);

    if (!r.ok) {
      return res.status(502).json({ error: 'remote api error', status: r.status });
    }

    const json = await r.json();
    return res.json({ source: 'api', data: json });
  } catch (err) {
    console.error('[pincode] ERROR:', err);
    res.status(500).json({ error: 'server error' });
  }
});

// Transliteration / translation endpoint (pluggable)
app.post('/transliterate', async (req, res) => {
  try {
    const { text, target_lang } = req.body;
    if (!text) return res.status(400).json({ error: 'text required' });

    // If user supplied TRANSLIT_API_URL, forward request to that API (recommended)
    if (process.env.TRANSLIT_API_URL) {
      const r = await fetch(process.env.TRANSLIT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, target_lang })
      });
      const json = await r.json();
      return res.json({ source: 'remote', result: json });
    }

    // Fallback: echo back (no real transliteration) — replace this with real service later
    return res.json({ source: 'fallback', result: text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// Health
app.get('/health', (req, res) => res.json({ ok: true }));

// Start
app.listen(PORT, async () => {
  console.log(`NodiBoard listening on ${PORT}`);
  // Ensure migrations run (if using programmatic approach, optional)
  // If you prefer, run migrations via `npm run migrate` before starting
});
