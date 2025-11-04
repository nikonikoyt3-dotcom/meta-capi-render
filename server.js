
require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public'));

function sha256(value) {
  if (!value) return undefined;
  const norm = String(value).trim().toLowerCase();
  return crypto.createHash('sha256').update(norm).digest('hex');
}

app.post('/capi/track', async (req, res) => {
  try {
    const { event_name = 'Purchase', event_id, value, currency, email, phone } = req.body || {};
    const pixelId = process.env.META_PIXEL_ID;
    const token = process.env.META_ACCESS_TOKEN;
    const version = process.env.GRAPH_API_VERSION || 'v19.0';
    const testCode = process.env.META_TEST_EVENT_CODE;

    if (!pixelId || !token) throw new Error('Missing META_PIXEL_ID or META_ACCESS_TOKEN');

    const payload = {
      data: [{
        event_name,
        event_time: Math.floor(Date.now() / 1000),
        event_id,
        action_source: 'website',
        user_data: {
          em: email ? [sha256(email)] : undefined,
          ph: phone ? [sha256(phone)] : undefined
        },
        custom_data: { value: value ?? 0, currency: currency ?? 'JPY' }
      }]
    };
    if (testCode) payload.test_event_code = testCode;

    const response = await fetch(`https://graph.facebook.com/${version}/${pixelId}/events?access_token=${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await response.json();
    if (!response.ok) throw new Error(JSON.stringify(json));
    res.json({ ok: true, meta: json });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'public', 'capi-test.html')));
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`CAPI server running on ${port}`));
