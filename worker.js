// LoveNote worker — login-free gifts. Buyers never sign in; the unguessable gift link is the key.
const PRICE = 9900;                  // ₹99 in paise
const TEMPLATES = ['birthday', 'girlfriend'];
const MAX_PHOTOS = 10;
const CAKES = ['chocolate', 'strawberry', 'vanilla'];
const PIN_TRIES = 5, PIN_LOCK_MS = 10 * 60 * 1000;
const MUSIC_BUCKET = 'lovenote-music';
const MAX_SONG_BYTES = 15 * 1024 * 1024;
const EXPIRY_MS = 90 * 24 * 3600 * 1000;

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const uuid = x => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const mediaKey = x => typeof x === 'string' && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|mp4|m4a|webm|ogg)$/.test(x);
const musicKey = x => typeof x === 'string' && /^music\/[0-9a-f-]{36}\.(mp3|m4a|ogg)$/.test(x);
const songSrc = x => musicKey(x) || (typeof x === 'string' && x.length <= 500 && /^https:\/\/[^\s]+$/i.test(x));
const str = (s, n) => typeof s === 'string' && s.length <= n;

export default {
  async fetch(req, env) {
    try {
      const u = new URL(req.url), path = u.pathname;
      const base = (env.SUPABASE_URL || '').replace(/\/$/, '');

      // ---------- Supabase / Razorpay helpers ----------
      const call = async (route, { method = 'GET', body, key = env.SUPABASE_SECRET_KEY, bearer, extra = {} } = {}) => {
        const headers = { apikey: key, 'Content-Type': 'application/json', ...extra };
        if (bearer) headers.Authorization = 'Bearer ' + bearer;
        const r = await fetch(base + route, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
        const t = await r.text();
        if (!r.ok) {
          let d = {}; try { d = JSON.parse(t); } catch {}
          const e = new Error(d.msg || d.message || d.error_description || 'Supabase request failed');
          e.upstreamStatus = r.status; throw e;
        }
        return t ? JSON.parse(t) : null;
      };
      const storage = async (route, opts = {}) => {
        const key = env.SUPABASE_SECRET_KEY;
        const headers = { apikey: key, ...opts.headers };
        // Legacy service-role keys are JWTs; modern sb_secret keys are not bearer JWTs.
        if (typeof key === 'string' && /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)) headers.Authorization = 'Bearer ' + key;
        const r = await fetch(base + '/storage/v1/' + route, { ...opts, headers });
        if (!r.ok) {
          const e = new Error('Storage request failed'); e.storageStatus = r.status;
          throw e;
        }
        return r;
      };
      const db = (query, opts) => call('/rest/v1/gifts' + query, opts);
      const rz = async (route, body) => {
        if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) throw Error('Payments not configured');
        const r = await fetch('https://api.razorpay.com/v1/' + route, {
          method: body ? 'POST' : 'GET',
          headers: { Authorization: 'Basic ' + btoa(env.RAZORPAY_KEY_ID + ':' + env.RAZORPAY_KEY_SECRET), 'Content-Type': 'application/json' },
          body: body ? JSON.stringify(body) : undefined
        });
        if (!r.ok) throw Error('Payment provider request failed');
        return r.json();
      };
      const sign = async x => {
        if (!mediaKey(x)) return /^https:\/\//i.test(x) ? x : '';
        const r = await storage('object/sign/lovenote-media/' + x, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 3600 }) });
        const j = await r.json();
        return base + '/storage/v1' + j.signedURL;
      };
      const rest = (table, query = '', opts) => call('/rest/v1/' + table + query, opts);
      // Use the single-object endpoint: uploaded keys are bucket-relative, not full paths.
      // A malformed or missing object must not hide every other song in the library.
      const signMusicFile = async key => {
        if (!musicKey(key)) return '';
        const route = '/storage/v1/object/sign/' + MUSIC_BUCKET + '/' + key;
        const r = await storage('object/sign/' + MUSIC_BUCKET + '/' + key, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ expiresIn: 21600 })
        });
        const j = await r.json(), raw = j.signedURL || j.signedUrl;
        if (typeof raw !== 'string' || !raw) throw Error('Storage did not return a signed music URL');
        const signed = new URL(raw.startsWith('/object/') ? '/storage/v1' + raw : raw, base + '/');
        const token = signed.searchParams.get('token');
        if (signed.origin !== new URL(base).origin || signed.pathname !== route || !token || !/^[A-Za-z0-9_.-]+$/.test(token))
          throw Error('Storage returned an invalid signed music URL');
        const local = new URL('/api/music-stream', u.origin);
        local.searchParams.set('key', key); local.searchParams.set('token', token);
        return local.href;
      };
      const signMusic = async srcs => {
        const out = Object.create(null), keys = [...new Set(srcs.filter(musicKey))];
        for (let i = 0; i < keys.length; i += 6) await Promise.all(keys.slice(i, i + 6).map(async key => {
          try { out[key] = await signMusicFile(key); }
          catch (e) { console.warn('Music signing failed', e.storageStatus || e.message); }
        }));
        for (const s of srcs) if (!musicKey(s) && songSrc(s)) out[s] = s;
        return out;
      };
      const validateMusicFile = async key => {
        try { await signMusicFile(key); return null; }
        catch (e) {
          console.warn('Music validation failed', e.storageStatus || e.message);
          if (e.storageStatus === 404) return json({ error: 'Uploaded audio was not found in storage. Select the file and upload again.' }, 404);
          if (e.storageStatus === 401 || e.storageStatus === 403) return json({ error: 'Music storage access denied. Check the Supabase server key and private bucket.' }, 502);
          return json({ error: 'Could not verify the uploaded audio. Check music storage or retry Save song.' }, 502);
        }
      };
      // Per-template settings; falls back to code defaults if migration-v4 has not been run.
      const tplConfig = async id => {
        try {
          const r = (await rest('templates', '?select=enabled,price,default_song&id=eq.' + encodeURIComponent(id)))[0];
          return { enabled: r ? r.enabled !== false : true, price: r?.price || PRICE, defaultSong: r?.default_song || null };
        } catch { return { enabled: true, price: PRICE, defaultSong: null }; }
      };
      // Returns null for the admin, otherwise an error Response.
      const adminDeny = async () => {
        const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
        if (!token) return json({ error: 'Please log in' }, 401);
        let user; try { user = await call('/auth/v1/user', { key: env.SUPABASE_PUBLISHABLE_KEY, bearer: token }); } catch { return json({ error: 'Please log in' }, 401); }
        if (!env.ADMIN_USER_ID || user.id !== env.ADMIN_USER_ID || !user.email_confirmed_at) return json({ error: 'Access denied' }, 403);
        return null;
      };
      // PIN hashing (PBKDF2). The PIN itself is never stored.
      const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
      const pinHash = async (pin, saltHex) => {
        const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
        return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(saltHex.match(/../g), x => parseInt(x, 16)), iterations: 100000 }, k, 256));
      };
      const sameStr = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
      // Everything the gift page may show. Built from an allowlist so secrets in the payload (PIN hash, attempt counters) can never leak.
      const giftData = async p => {
        const data = {
          template: p.template || 'birthday', name: p.name, sender: p.sender, age: p.age, letter: p.letter, reasons: p.reasons, cake: CAKES.includes(p.cake) ? p.cake : 'strawberry',
          photos: await Promise.all((p.photos || []).map(sign)), captions: Array.isArray(p.captions) ? p.captions : [], video: p.video ? await sign(p.video) : ''
        };
        if (p.template === 'girlfriend') {
          const g = p.gf || {};
          data.gf = { first: g.first, occasion: g.occasion, relation: g.relation, vibe: g.vibe, month: g.month, year: g.year, seal: g.seal, sticker: g.sticker, promises: Array.isArray(g.promises) ? g.promises : [] };
        }
        if (p.voice) { try { data.voice = await sign(p.voice); } catch { /* Optional audio unavailable; retain the rest of the gift. */ } }
        // Explicit silence is different from an old gift that never stored a default.
        if (p.songId === 'none') { data.songId = 'none'; return data; }
        try {
          if (uuid(p.songId)) {
            data.songId = p.songId;
            const s = (await rest('songs', '?select=title,artist,src&id=eq.' + p.songId))[0];
            const url = s && (await signMusic([s.src]))[s.src];
            if (url) data.song = { title: s.title, artist: s.artist, url };
            else data.songUnavailable = true;
          } else {
            const template = TEMPLATES.includes(p.template) ? p.template : 'birthday';
            const cfg = await tplConfig(template);
            const rows = await rest('songs', '?select=id,title,artist,src&active=eq.true&templates=cs.' + encodeURIComponent('{' + template + '}') + '&order=created_at.asc');
            const urls = await signMusic(rows.map(s => s.src));
            const playable = rows.filter(s => urls[s.src]);
            const s = playable.find(s => s.id === cfg.defaultSong) || playable[0];
            if (s) { data.songId = s.id; data.song = { title: s.title, artist: s.artist, url: urls[s.src] }; }
            else data.songUnavailable = true;
          }
        } catch { data.songUnavailable = true; }
        return data;
      };
      const hmac = async (secret, message, signature) => {
        if (!secret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
        const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
        return crypto.subtle.verify('HMAC', k, Uint8Array.from(signature.match(/../g), x => parseInt(x, 16)), new TextEncoder().encode(message));
      };
      // Mark a gift paid only if the captured payment matches the order exactly.
      const settle = async (g, pay) => {
        if (!g || pay.status !== 'captured' || pay.amount !== g.amount || pay.order_id !== g.order_id || pay.currency !== 'INR') return false;
        if (g.status === 'paid') return g.payment_id === pay.id;
        await db('?id=eq.' + g.id + '&status=eq.pending', { method: 'PATCH', body: { status: 'paid', payment_id: pay.id, expires_at: new Date(Date.now() + EXPIRY_MS).toISOString() } });
        return true;
      };

      // ---------- Razorpay webhook (backup if the buyer closes the tab) ----------
      if (path === '/api/webhook' && req.method === 'POST') {
        const raw = await req.text();
        if (raw.length > 200000) return json({ error: 'Too large' }, 413);
        if (!await hmac(env.RAZORPAY_WEBHOOK_SECRET, raw, req.headers.get('x-razorpay-signature'))) return json({ error: 'Invalid signature' }, 401);
        let event; try { event = JSON.parse(raw); } catch { return json({ error: 'Invalid event' }, 400); }
        if (event.event !== 'payment.captured') return json({ ok: true });
        const id = event.payload?.payment?.entity?.id;
        if (!id) return json({ error: 'Invalid event' }, 400);
        const pay = await rz('payments/' + encodeURIComponent(id));
        const rows = await db('?select=*&order_id=eq.' + encodeURIComponent(pay.order_id));
        if (!rows.length) return json({ error: 'Order not found' }, 503);
        if (!await settle(rows[0], pay)) return json({ error: 'Payment mismatch' }, 409);
        return json({ ok: true });
      }

      // ---------- Public gift page ----------
      if (path.startsWith('/g/')) {
        const id = path.slice(3);
        if (!uuid(id)) return new Response('Not found', { status: 404 });
        const rows = await db('?select=payload,expires_at&id=eq.' + id + '&status=eq.paid');
        if (!rows.length) return new Response('Not found', { status: 404 });
        const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
        if (rows[0].expires_at && Date.parse(rows[0].expires_at) < Date.now())
          return new Response('<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body style="font:18px system-ui;text-align:center;padding:20vh 24px;background:#21142e;color:#fff"><h1>This gift has expired 💔</h1><p>Gift links stay live for 90 days.</p>', { status: 410, headers });
        const { draft, pin, pinFail, ...payload } = rows[0].payload;
        const locked = payload.unlockAt && Date.parse(payload.unlockAt) > Date.now();
        // While locked (time or PIN), the server sends no gift content at all.
        const data = locked
          ? { locked: true, unlockAt: payload.unlockAt, name: payload.name }
          : pin
            ? { pinRequired: true, id, name: payload.name, sender: payload.sender, hint: payload.hint || '', len: pin.len }
            : await giftData(payload);
        const html = await (await env.ASSETS.fetch(new Request(new URL(payload.template === 'girlfriend' ? '/girlfriend-gift.html' : '/surprise.html', u)))).text();
        const inject = JSON.stringify(data).replace(/</g, '\\u003c');
        return new Response(html.replace('<script>', () => `<script>window.__LOVE_GIFT__=${inject};</script><script>`), { headers });
      }

      // ---------- Static assets ----------
      if (!path.startsWith('/api/')) {
        const r = await env.ASSETS.fetch(req);
        const out = new Response(r.body, r);
        out.headers.set('Referrer-Policy', 'no-referrer');
        out.headers.set('X-Content-Type-Options', 'nosniff');
        return out;
      }

      if (req.method === 'POST' && req.headers.get('Origin') && req.headers.get('Origin') !== u.origin) return json({ error: 'Invalid origin' }, 403);

      // ---------- Public read-only config for the builder pages ----------
      if (path === '/api/config' && req.method === 'GET') {
        const out = {};
        for (const id of TEMPLATES) { const c = await tplConfig(id); out[id] = { enabled: c.enabled, price: c.price }; }
        return json({ templates: out });
      }
      if (path === '/api/songs' && req.method === 'GET') {
        const t = u.searchParams.get('template');
        if (!TEMPLATES.includes(t)) return json({ error: 'Unknown template' }, 400);
        let rows = [];
        try { rows = await rest('songs', '?select=id,title,artist,src&active=eq.true&templates=cs.' + encodeURIComponent('{' + t + '}') + '&order=created_at.asc'); } catch {}
        const urls = await signMusic(rows.map(r => r.src));
        const playable = rows.filter(r => urls[r.src]);
        const preferred = (await tplConfig(t)).defaultSong;
        return json({ defaultSong: playable.find(r => r.id === preferred)?.id || playable[0]?.id || null, songs: playable.map(r => ({ id: r.id, title: r.title, artist: r.artist, url: urls[r.src] })) });
      }

      // Serve only the configured private bucket and its signed object.
      // Safari probes audio with byte ranges; some storage/CDN responses ignore them.
      if (path === '/api/music-stream' && (req.method === 'GET' || req.method === 'HEAD')) {
        const key = u.searchParams.get('key'), token = u.searchParams.get('token');
        if (!musicKey(key) || !token || token.length > 4096 || !/^[A-Za-z0-9_.-]+$/.test(token)) return json({ error: 'Invalid music link' }, 400);
        const target = new URL(base + '/storage/v1/object/sign/' + MUSIC_BUCKET + '/' + key);
        target.searchParams.set('token', token);
        const rangeHdr = req.headers.get('Range');
        const m = rangeHdr && /^bytes=(\d*)-(\d*)$/.exec(rangeHdr);
        if (rangeHdr && (!m || (!m[1] && !m[2]))) return new Response(null, { status: 416 });
        const types = { mp3:'audio/mpeg', m4a:'audio/mp4', ogg:'audio/ogg' };
        const responseHeaders = () => new Headers({ 'Content-Type': types[key.split('.').pop()], 'Accept-Ranges':'bytes', 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer' });
        const errorResponse = upstream => {
          if (upstream.status === 416) {
            const out = responseHeaders(), cr = upstream.headers.get('Content-Range'); if (cr) out.set('Content-Range', cr);
            return new Response(null, { status:416, headers:out });
          }
          if ([400,401,403].includes(upstream.status)) return json({ error:'Audio link invalid or expired. Refresh audio.' }, 403);
          return json({ error:'Music storage unavailable' }, upstream.status === 404 ? 404 : 502);
        };
        // Do not forward any service credentials. Signed redirects may be followed.
        const get = range => fetch(target.href, { method:'GET', headers:range ? { Range:range, 'Accept-Encoding':'identity' } : { 'Accept-Encoding':'identity' }, redirect:'follow' });
        try {
          let upstream = await get(req.method === 'HEAD' ? 'bytes=0-0' : rangeHdr);
          if (!upstream.ok) return errorResponse(upstream);
          let out = responseHeaders(), cr = upstream.headers.get('Content-Range');
          const validPartial = upstream.status === 206 && /^bytes \d+-\d+\/\d+$/.test(cr || '');
          if (req.method === 'HEAD') {
            const total = validPartial ? cr.split('/')[1] : upstream.headers.get('Content-Length');
            if (total && /^\d+$/.test(total)) out.set('Content-Length', total);
            await upstream.body?.cancel();
            return new Response(null, { status:200, headers:out });
          }
          if (m && validPartial) {
            const length = upstream.headers.get('Content-Length');
            out.set('Content-Range', cr); if (length) out.set('Content-Length', length);
            return new Response(upstream.body, { status:206, headers:out });
          }
          if (upstream.status === 206) {
            await upstream.body?.cancel();
            upstream = await get(null);
            if (!upstream.ok) return errorResponse(upstream);
            if (upstream.status !== 200) return json({ error:'Unexpected partial audio response' }, 502);
          }
          if (!m) {
            const length = upstream.headers.get('Content-Length'); if (length && !upstream.headers.get('Content-Encoding')) out.set('Content-Length',length);
            return new Response(upstream.body, { status:200, headers:out });
          }
          // Range ignored: read at most the configured upload limit and serve exact bytes.
          const declared = Number(upstream.headers.get('Content-Length') || 0);
          if (declared > MAX_SONG_BYTES) { await upstream.body?.cancel(); return json({ error:'Audio file exceeds limit' }, 413); }
          const buf = await upstream.arrayBuffer(), total = buf.byteLength;
          if (total > MAX_SONG_BYTES) return json({ error:'Audio file exceeds limit' }, 413);
          const from = m[1] === '' ? Math.max(0,total-Number(m[2])) : Number(m[1]);
          const to = m[1] === '' || m[2] === '' ? total-1 : Math.min(total-1,Number(m[2]));
          if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from >= total || from > to) {
            out.set('Content-Range','bytes */'+total);return new Response(null,{status:416,headers:out});
          }
          out.set('Content-Range','bytes '+from+'-'+to+'/'+total);out.set('Content-Length',String(to-from+1));
          return new Response(buf.slice(from,to+1),{status:206,headers:out});
        } catch (e) {
          console.warn('Music streaming failed',e?.name || 'Error');
          return json({ error:'Music streaming temporarily unavailable' },502);
        }
      }

      // ---------- Admin: upload a song file ----------
      if (path === '/api/admin/upload' && req.method === 'POST') {
        const deny = await adminDeny(); if (deny) return deny;
        const types = { 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/ogg': 'ogg' };
        const type = (req.headers.get('content-type') || '').split(';')[0], ext = types[type];
        if (!ext) return json({ error: 'Use an MP3, M4A or OGG file' }, 400);
        if (Number(req.headers.get('content-length')) > MAX_SONG_BYTES) return json({ error: 'Maximum 15 MB' }, 413);
        const data = await req.arrayBuffer();
        if (!data.byteLength || data.byteLength > MAX_SONG_BYTES) return json({ error: 'Maximum 15 MB' }, 413);
        const b = new Uint8Array(data), ascii = (a, z) => String.fromCharCode(...b.slice(a, z));
        const ok = ext === 'mp3' && (ascii(0, 3) === 'ID3' || b[0] === 255 && (b[1] & 224) === 224) || ext === 'm4a' && ascii(4, 8) === 'ftyp' || ext === 'ogg' && ascii(0, 4) === 'OggS';
        if (!ok) return json({ error: 'File content does not match an audio file' }, 400);
        const key = 'music/' + crypto.randomUUID() + '.' + ext;
        try {
          await storage('object/' + MUSIC_BUCKET + '/' + key, { method: 'POST', headers: { 'Content-Type': type, 'x-upsert': 'false' }, body: data });
        } catch (e) {
          console.warn('Music upload failed', e.storageStatus || e.message);
          return json({ error: e.storageStatus === 401 || e.storageStatus === 403 ? 'Music storage access denied. Check the Supabase server key.' : e.storageStatus === 404 ? 'Music bucket unavailable. Run migration-v4.sql if it is missing.' : 'Audio upload failed. Check the music bucket and retry.' }, 502);
        }
        return json({ key });
      }

      // ---------- Anonymous photo upload (stored under a per-draft folder) ----------
      if (path === '/api/upload' && req.method === 'POST') {
        const draft = u.searchParams.get('draft');
        if (!uuid(draft)) return json({ error: 'Invalid draft' }, 400);
        const isVoice = u.searchParams.get('kind') === 'voice';
        const types = isVoice ? { 'audio/mp4': 'm4a', 'audio/webm': 'webm', 'audio/ogg': 'ogg' } : { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
        const type = req.headers.get('content-type'), ext = types[type];
        if (!ext) return json({ error: 'Unsupported media type' }, 400);
        if (Number(req.headers.get('content-length')) > 10485760) return json({ error: 'Maximum 10 MB' }, 413);
        const data = await req.arrayBuffer();
        if (!data.byteLength || data.byteLength > 10485760) return json({ error: 'Maximum 10 MB' }, 413);
        const b = new Uint8Array(data), ascii = (a, z) => String.fromCharCode(...b.slice(a, z));
        const ok = ext === 'jpg' && b[0] === 255 && b[1] === 216 || ext === 'png' && b[0] === 137 && ascii(1, 4) === 'PNG' || ext === 'webp' && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP' || ext === 'm4a' && ascii(4,8) === 'ftyp' || ext === 'webm' && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 || ext === 'ogg' && ascii(0,4) === 'OggS';
        if (!ok) return json({ error: 'Invalid file content' }, 400);
        const key = draft + '/' + crypto.randomUUID() + '.' + ext;
        await storage('object/lovenote-media/' + key, { method: 'POST', headers: { 'Content-Type': type, 'x-upsert': 'false' }, body: data });
        return json({ key });
      }

      // ---------- JSON body ----------
      let body = {};
      if (req.method === 'POST') {
        const raw = await req.text();
        if (raw.length > 100000) return json({ error: 'Request too large' }, 413);
        try { body = JSON.parse(raw); } catch { return json({ error: 'Invalid request format' }, 400); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request' }, 400);
      }

      // ---------- Unlock a PIN-protected gift ----------
      if (path === '/api/unlock' && req.method === 'POST') {
        if (!uuid(body.id) || typeof body.pin !== 'string' || !/^(\d{4}|\d{6})$/.test(body.pin)) return json({ error: 'Enter the PIN' }, 400);
        const g = (await db('?select=payload,expires_at&status=eq.paid&id=eq.' + body.id))[0];
        if (!g || !g.payload.pin) return json({ error: 'Gift not found' }, 404);
        if (g.expires_at && Date.parse(g.expires_at) < Date.now()) return json({ error: 'This gift has expired' }, 410);
        if (g.payload.unlockAt && Date.parse(g.payload.unlockAt) > Date.now()) return json({ error: 'Not yet' }, 403);
        const pf = g.payload.pinFail || { n: 0, until: 0 };
        if (pf.until > Date.now()) return json({ error: 'Too many wrong tries. Try again in ' + Math.ceil((pf.until - Date.now()) / 60000) + ' min.' }, 429);
        const ok = sameStr(await pinHash(body.pin, g.payload.pin.salt), g.payload.pin.hash);
        const save = pinFail => db('?id=eq.' + body.id, { method: 'PATCH', body: { payload: { ...g.payload, pinFail } } });
        if (!ok) {
          const n = (pf.n || 0) + 1;
          if (n >= PIN_TRIES) { await save({ n: 0, until: Date.now() + PIN_LOCK_MS }); return json({ error: 'Too many wrong tries. Try again in 10 min.' }, 429); }
          await save({ n, until: 0 });
          return json({ error: 'Wrong PIN. ' + (PIN_TRIES - n) + ' tries left.' }, 401);
        }
        if (pf.n) await save({ n: 0, until: 0 });
        const { draft, pin, pinFail, ...payload } = g.payload;
        return json(await giftData(payload));
      }

      // ---------- Create order ----------
      if (path === '/api/checkout' && req.method === 'POST') {
        const g = body;
        const own = s => mediaKey(s) && s.startsWith(g.draft + '/') && /\.(jpg|png|webp)$/.test(s);
        const gf = g.gf;
        if (g.template === 'girlfriend') {
          if (!gf || typeof gf !== 'object' || Array.isArray(gf) || !str(gf.first,160) || !str(gf.occasion,80) || !str(gf.relation,80) || !str(gf.vibe,80) || !str(gf.seal,20) || !str(gf.sticker,20) || !Number.isInteger(gf.month) || !Number.isInteger(gf.year) || !(gf.month === 0 && gf.year === 0 || gf.month >= 1 && gf.month <= 12 && gf.year >= 1900 && gf.year <= new Date().getFullYear()) || !Array.isArray(gf.promises) || (gf.promises.length < 1 || gf.promises.length > 5) || !gf.promises.every(s => str(s,300) && s.trim()) || !(g.voice === undefined || mediaKey(g.voice) && g.voice.startsWith(g.draft+'/') && /\.(m4a|webm|ogg)$/.test(g.voice))) return json({error:'Invalid girlfriend gift details'},400);
        }
        if (g.voice !== undefined && !(mediaKey(g.voice) && g.voice.startsWith(g.draft + '/') && /\.(m4a|webm|ogg)$/.test(g.voice))) return json({ error: 'Invalid voice recording' }, 400);
        let unlockAt = '';
        if (g.unlockAt) {
          const t = Date.parse(g.unlockAt);
          if (!Number.isFinite(t) || t < Date.now() - 3600e3 || t > Date.now() + 366 * 864e5) return json({ error: 'Invalid unlock time' }, 400);
          unlockAt = new Date(t).toISOString();
        }
        if (!TEMPLATES.includes(g.template) || !uuid(g.requestId) || !uuid(g.draft) ||
            !str(g.name, 80) || !g.name || !str(g.sender, 80) || !g.sender || !str(g.age, 10) || !str(g.letter, 5000) || !g.letter ||
            !Array.isArray(g.reasons) || (g.template === 'girlfriend' ? g.reasons.length < 1 || g.reasons.length > 5 : g.reasons.length !== 5) || !g.reasons.every(s => str(s, 300) && s.trim()) ||
            !Array.isArray(g.photos) || g.photos.length > MAX_PHOTOS || !g.photos.every(own) ||
            !(g.cake === undefined || CAKES.includes(g.cake)) ||
            !(g.captions === undefined || Array.isArray(g.captions) && g.captions.length === g.photos.length && g.captions.every(c => str(c, 80))) ||
            !(g.pin === undefined || g.pin === '' || typeof g.pin === 'string' && /^(\d{4}|\d{6})$/.test(g.pin)) || !(g.hint === undefined || str(g.hint, 80)))
          return json({ error: 'Invalid gift details' }, 400);
        const id = g.requestId;
        const existing = (await db('?select=*&id=eq.' + id))[0];
        if (existing) {
          if (existing.payload?.draft !== g.draft) return json({ error: 'Invalid request' }, 409);
          return json({ id, order: existing.order_id, amount: existing.amount, key: env.RAZORPAY_KEY_ID, status: existing.status });
        }
        const cfg = await tplConfig(g.template);
        if (!cfg.enabled) return json({ error: 'This gift is temporarily unavailable.' }, 503);
        let songId = '';
        if (g.songId === 'none') songId = 'none';
        else if (g.songId) {
          const s = uuid(g.songId) ? (await rest('songs', '?select=id,templates&active=eq.true&id=eq.' + g.songId))[0] : null;
          if (!s || !s.templates.includes(g.template)) return json({ error: 'That song is no longer available. Please pick another.' }, 400);
          songId = g.songId;
        }
        let pin;
        if (g.pin) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); pin = { salt, hash: await pinHash(g.pin, salt), len: g.pin.length }; }
        const order = await rz('orders', { amount: cfg.price, currency: 'INR', receipt: id });
        await db('', { method: 'POST', body: {
          id, owner: null, name: g.name, plan: 'standard', amount: cfg.price, order_id: order.id,
          payload: { template: g.template, draft: g.draft, name: g.name, sender: g.sender, age: g.age, letter: g.letter, reasons: g.reasons, photos: g.photos, captions: g.captions || g.photos.map(() => ''), cake: g.cake || 'strawberry', video: '', unlockAt, songId, ...(g.template === 'girlfriend' ? { gf: { first: gf.first, occasion: gf.occasion, relation: gf.relation, vibe: gf.vibe, month: gf.month, year: gf.year, seal: gf.seal, sticker: gf.sticker, promises: gf.promises } } : {}), ...(g.voice ? { voice: g.voice } : {}), ...(pin ? { pin, hint: (g.hint || '').trim() } : {}) }
        } });
        return json({ id, order: order.id, amount: cfg.price, key: env.RAZORPAY_KEY_ID });
      }

      // ---------- Confirm payment (signature proves it came from Razorpay Checkout) ----------
      if (path === '/api/verify' && req.method === 'POST') {
        const p = body;
        if (!uuid(p.id)) return json({ error: 'Gift not found' }, 404);
        const g = (await db('?select=*&id=eq.' + p.id))[0];
        if (!g) return json({ error: 'Gift not found' }, 404);
        if (typeof p.razorpay_payment_id !== 'string' || p.razorpay_order_id !== g.order_id || !await hmac(env.RAZORPAY_KEY_SECRET, g.order_id + '|' + p.razorpay_payment_id, p.razorpay_signature)) return json({ error: 'Invalid payment signature' }, 400);
        let pay;
        try { pay = await rz('payments/' + encodeURIComponent(p.razorpay_payment_id)); }
        catch (e) { if (e.message === 'Payments not configured') throw e; return json({ error: 'Could not confirm the payment right now' }, 502); }
        if (!await settle(g, pay)) return json({ error: 'Payment not captured' }, 400);
        return json({ id: g.id });
      }

      // ---------- "Paid but no link?" — payment ID is the proof ----------
      if (path === '/api/recover' && req.method === 'POST') {
        if (typeof body.paymentId !== 'string' || !/^pay_[A-Za-z0-9]{8,30}$/.test(body.paymentId.trim())) return json({ error: 'Enter a payment ID like pay_AbC123…' }, 400);
        let pay;
        try { pay = await rz('payments/' + encodeURIComponent(body.paymentId.trim())); }
        catch (e) { if (e.message === 'Payments not configured') throw e; return json({ error: 'We could not find that payment. Check the ID and try again.' }, 404); }
        if (!pay.order_id) return json({ error: 'No gift found for this payment' }, 404);
        const g = (await db('?select=*&order_id=eq.' + encodeURIComponent(pay.order_id)))[0];
        if (!g) return json({ error: 'No gift found for this payment' }, 404);
        if (!await settle(g, pay)) return json({ error: 'This payment is not completed yet' }, 409);
        return json({ id: g.id });
      }

      // ---------- Admin (only part that still needs an account) ----------
      if (path === '/api/login' && req.method === 'POST') {
        if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return json({ error: 'Authentication configuration missing.' }, 503);
        if (typeof body.email !== 'string' || typeof body.password !== 'string') return json({ error: 'Enter your email and password.' }, 400);
        try {
          const d = await call('/auth/v1/token?grant_type=password', { method: 'POST', key: env.SUPABASE_PUBLISHABLE_KEY, body: { email: body.email.trim(), password: body.password } });
          return d?.access_token ? json({ token: d.access_token }) : json({ error: 'Login did not return a session.' }, 502);
        } catch (e) {
          const c = e.upstreamStatus;
          if (c === 429) return json({ error: 'Too many attempts. Please wait.' }, 429);
          if (c === 400 || c === 422) return json({ error: e.message }, c);
          return json({ error: 'Authentication failed.' }, 401);
        }
      }
      if (path === '/api/admin' && req.method === 'GET') {
        const deny = await adminDeny(); if (deny) return deny;
        const [gifts, songs] = await Promise.all([
          db('?select=id,name,plan,amount,status,created_at,expires_at,template:payload->>template,song_id:payload->>songId&order=created_at.desc&limit=500'),
          rest('songs', '?select=*&order=created_at.desc').catch(() => null)
        ]);
        if (!songs) return json({ error: 'Run migration-v4.sql in Supabase first.' }, 503);
        const urls = await signMusic(songs.map(s => s.src));
        const templates = await Promise.all(TEMPLATES.map(async id => ({ id, ...await tplConfig(id), defaultPrice: PRICE })));
        return json({ gifts, templates, songs: songs.map(s => ({ ...s, url: urls[s.src] || '' })) });
      }

      // Read-only, administrator-only payment inspection; never changes order or gift state.
      if (path === '/api/admin/payment-status' && req.method === 'GET') {
        const deny = await adminDeny(); if (deny) return deny;
        const id = u.searchParams.get('id');
        if (!uuid(id)) return json({error:'Gift not found'},404);
        const g = (await db('?select=id,status,order_id,amount&id=eq.' + id))[0];
        if (!g) return json({error:'Gift not found'},404);
        if (g.status === 'paid') return json({state:'paid'});
        if (!g.order_id) return json({state:'unconfirmed'});
        try {
          const result = await rz('orders/' + encodeURIComponent(g.order_id) + '/payments');
          const items = Array.isArray(result.items) ? result.items.filter(p=>p.order_id===g.order_id && p.amount===g.amount && p.currency==='INR') : [];
          const captured = items.some(p=>p.status==='captured');
          const failed = items.length>0 && items.every(p=>p.status==='failed');
          return json({state:captured?'captured':failed?'failed':'unconfirmed'});
        } catch { return json({error:'Unable to check Razorpay right now. Retry later.'},502); }
      }

      // Refresh an admin preview link without reloading all gifts or revealing server keys.
      if (path === '/api/admin/song-preview' && req.method === 'GET') {
        const deny = await adminDeny(); if (deny) return deny;
        const id = u.searchParams.get('id');
        if (!uuid(id)) return json({ error: 'Invalid song' }, 400);
        const s = (await rest('songs', '?select=src&id=eq.' + id))[0];
        if (!s) return json({ error: 'Song not found' }, 404);
        if (musicKey(s.src)) {
          try { return json({ url: await signMusicFile(s.src) }); }
          catch (e) {
            console.warn('Admin music preview failed', e.storageStatus || e.message);
            return json({ error: e.storageStatus === 404 ? 'Audio file missing. Edit the song and re-upload it.' : 'Unable to load music from storage. Check configuration and retry.' }, e.storageStatus === 404 ? 404 : 502);
          }
        }
        return songSrc(s.src) ? json({ url: s.src }) : json({ error: 'Invalid audio URL' }, 400);
      }
      // ---------- Admin: songs, templates, gifts ----------
      if (path === '/api/admin/songs' && req.method === 'POST') {
        const deny = await adminDeny(); if (deny) return deny;
        const clean = b => {
          if (!str(b.title, 120) || !b.title.trim()) return 'Enter a song title';
          if (!str(b.artist ?? '', 120)) return 'Artist is too long';
          if (!songSrc(b.src)) return 'Upload a file or paste an https:// link';
          if (!Array.isArray(b.templates) || !b.templates.length || !b.templates.every(t => TEMPLATES.includes(t))) return 'Pick at least one template';
          return '';
        };
        const fields = b => ({ title: b.title.trim(), artist: (b.artist || '').trim(), src: b.src, templates: [...new Set(b.templates)], active: b.active !== false });
        const dropFile = async src => { if (musicKey(src)) try { await storage('object/' + MUSIC_BUCKET + '/' + src, { method: 'DELETE' }); } catch {} };
        if (body.action === 'create') {
          const err = clean(body); if (err) return json({ error: err }, 400);
          if (musicKey(body.src)) { const err = await validateMusicFile(body.src); if (err) return err; }
          return json((await rest('songs', '', { method: 'POST', body: fields(body), extra: { Prefer: 'return=representation' } }))[0]);
        }
        if (!uuid(body.id)) return json({ error: 'Invalid song' }, 400);
        const old = (await rest('songs', '?select=src&id=eq.' + body.id))[0];
        if (!old) return json({ error: 'Song not found' }, 404);
        if (body.action === 'update') {
          const err = clean(body); if (err) return json({ error: err }, 400);
          if (body.src !== old.src && musicKey(body.src)) { const err = await validateMusicFile(body.src); if (err) return err; }
          await rest('songs', '?id=eq.' + body.id, { method: 'PATCH', body: fields(body) });
          if (old.src !== body.src) await dropFile(old.src);
          return json({ ok: true });
        }
        if (body.action === 'delete') {
          await rest('songs', '?id=eq.' + body.id, { method: 'DELETE' });
          await dropFile(old.src);
          return json({ ok: true });
        }
        return json({ error: 'Unknown action' }, 400);
      }
      if (path === '/api/admin/template' && req.method === 'POST') {
        const deny = await adminDeny(); if (deny) return deny;
        if (!TEMPLATES.includes(body.id)) return json({ error: 'Unknown template' }, 400);
        const price = body.price === null || body.price === '' ? null : Number(body.price);
        if (price !== null && !(Number.isInteger(price) && price >= 100 && price <= 1000000)) return json({ error: 'Price must be between ₹1 and ₹10,000' }, 400);
        if (body.defaultSong && !uuid(body.defaultSong)) return json({ error: 'Invalid song' }, 400);
        if (body.defaultSong) {
          const s = (await rest('songs', '?select=templates&id=eq.' + body.defaultSong))[0];
          if (!s || !s.templates.includes(body.id)) return json({ error: 'That song is not assigned to this template' }, 400);
        }
        await rest('templates', '?on_conflict=id', { method: 'POST', extra: { Prefer: 'resolution=merge-duplicates' }, body: { id: body.id, enabled: body.enabled !== false, price, default_song: body.defaultSong || null, updated_at: new Date().toISOString() } });
        return json({ ok: true });
      }
      if (path === '/api/admin/gift' && req.method === 'POST') {
        const deny = await adminDeny(); if (deny) return deny;
        if (!uuid(body.id)) return json({ error: 'Gift not found' }, 404);
        const g = (await db('?select=id,status,payload,expires_at&id=eq.' + body.id))[0];
        if (!g) return json({ error: 'Gift not found' }, 404);
        const patch = async b => db('?id=eq.' + g.id, { method: 'PATCH', body: b });
        if (body.action === 'extend') {
          if (g.status !== 'paid') return json({ error: 'Only paid gifts can be extended' }, 400);
          const days = Number(body.days || 30);
          if (!Number.isInteger(days) || days < 1 || days > 365) return json({ error: 'Days must be 1–365' }, 400);
          const from = Math.max(Date.now(), Date.parse(g.expires_at) || 0);
          const expires_at = new Date(from + days * 864e5).toISOString();
          await patch({ expires_at });
          return json({ ok: true, expires_at });
        }
        if (body.action === 'expire') { await patch({ expires_at: new Date().toISOString() }); return json({ ok: true }); }
        if (body.action === 'song') {
          let songId = 'none';
          if (body.songId === 'default') songId = '';   // '' = use the template's default song
          else if (body.songId) {
            const s = uuid(body.songId) ? (await rest('songs', '?select=id&id=eq.' + body.songId))[0] : null;
            if (!s) return json({ error: 'Song not found' }, 404);
            songId = body.songId;
          }
          await patch({ payload: { ...g.payload, songId } });
          return json({ ok: true });
        }
        return json({ error: 'Unknown action' }, 400);
      }
      return json({ error: 'Not found' }, 404);
    } catch (e) {
      return json({ error: e.message === 'Payments not configured' ? e.message : 'Request failed. Check configuration or try again.' }, 500);
    }
  }
};
