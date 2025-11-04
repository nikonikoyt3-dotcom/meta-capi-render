require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public'));

// --- CORS 設定（LPドメインを許可） ---
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', 'https://yt3.mixpeep.com');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  next();
});

// --- ユーティリティ ---
function sha256(value) {
  if (!value) return undefined;
  const norm = String(value).trim().toLowerCase();
  return crypto.createHash('sha256').update(norm).digest('hex');
}

// --- CAPI送信エンドポイント ---
app.post('/capi/track', async (req, res) => {
  try {
    // UA / IP / 参照URL も付与（マッチング精度アップ）
    const client_user_agent = req.headers['user-agent'];
    const client_ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const event_source_url = req.body?.event_source_url || req.headers.referer;

    // 受け取り。デフォルトは Lead（LPではViewContentを明示送信）
    const {
      event_name = 'Lead',
      event_id,
      value,
      currency,
      email,
      phone
    } = req.body || {};

    const pixelId = process.env.META_PIXEL_ID;
    const token = process.env.META_ACCESS_TOKEN;
    const version = process.env.GRAPH_API_VERSION || 'v19.0';
    const testCode = process.env.META_TEST_EVENT_CODE; // 本番は未設定推奨

    if (!pixelId || !token) {
      throw new Error('Missing META_PIXEL_ID or META_ACCESS_TOKEN');
    }

    const payload = {
      data: [{
        event_name,
        event_time: Math.floor(Date.now() / 1000),
        event_id,
        action_source: 'website',
        event_source_url, // 参照URL
        user_data: {
          em: email ? [sha256(email)] : undefined,
          ph: phone ? [sha256(phone)] : undefined,
          client_ip_address: client_ip,
          client_user_agent
        },
        custom_data: {
          value: value ?? 0,
          currency: currency ?? 'JPY'
        }
      }],
      client_user_agent
    };

    if (testCode) payload.test_event_code = testCode;

    const url = `https://graph.facebook.com/${version}/${pixelId}/events?access_token=${encodeURIComponent(token)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const json = await response.json();
    if (!response.ok) {
      throw new Error(`CAPI error ${response.status}: ${JSON.stringify(json)}`);
    }
    res.json({ ok: true, meta: json });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

// --- ルート（テストページ表示） ---
app.get('/', (_, res) => {
  res.sendFile(path.join(__dirname, 'public', 'capi-test.html'));
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`CAPI server running on ${port}`));
