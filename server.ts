import express from 'express';
import fs from 'fs';
import http from 'http';
import nodemailer from 'nodemailer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { fileURLToPath } from 'url';
import { LIBRAS_SIGNS, type StudyLevelId } from './src/data/librasSigns';
import {
  buildDynamicVlibrasStudyModule,
  buildDictionaryCategorySections,
  catalogItemToSign,
  DICTIONARY_CATEGORIES,
  formatVlibrasEntry,
  parseVlibrasTrie,
  pickDailyVlibrasEntry,
  queryVlibrasCatalog,
  type DictionaryCategoryId,
  type VlibrasCatalogItem,
  type VlibrasGlossKind,
} from './src/utils/vlibrasCatalog';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const VALID_CATEGORY_IDS = new Set<string>(DICTIONARY_CATEGORIES.map((c) => c.id));

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let cachedFirebaseApiKey: string | null = null;
function getFirebaseApiKey(): string | null {
  if (cachedFirebaseApiKey) return cachedFirebaseApiKey;
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf-8');
    const parsed = JSON.parse(raw) as { apiKey?: unknown };
    if (typeof parsed.apiKey === 'string' && parsed.apiKey.trim()) {
      cachedFirebaseApiKey = parsed.apiKey.trim();
      return cachedFirebaseApiKey;
    }
  } catch {
    // Config missing or unreadable
  }
  return null;
}

interface VerifiedFirebaseUser {
  localId: string;
  email: string;
  displayName?: string;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  const apiKey = getFirebaseApiKey();
  if (!apiKey || !idToken) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;

    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; displayName?: string }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email) return null;
    return {
      localId: user.localId,
      email: user.email,
      displayName: user.displayName,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function buildWelcomeEmailContent(rawName: string): {
  subject: string;
  text: string;
  html: string;
} {
  const cleanName = rawName.replace(/\s+/g, ' ').trim().slice(0, 40) || 'Estudante';
  const safeName = escapeHtml(cleanName);
  const subject = 'Boas-vindas ao DuoManos!';

  const text = [
    `Olá, ${cleanName}!`,
    '',
    'Seja muito bem-vindo(a) ao DuoManos!',
    'Sua conta foi criada com sucesso. Agora você pode praticar Língua Brasileira de Sinais (Libras) com nossos intérpretes 3D, explorar o dicionário, treinar pela câmera e acompanhar sua sequência diária de estudos.',
    '',
    'Bons estudos!',
    'Equipe DuoManos',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F6EDDE; padding: 32px 16px; color: #3B1E0E;">
      <div style="max-width: 520px; margin: 0 auto; background-color: #FFFDF9; border: 1px solid #E2D2BA; border-radius: 20px; padding: 28px;">
        <p style="margin: 0 0 8px; font-size: 13px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #8B5D8E;">
          DuoManos · Libras
        </p>
        <h1 style="margin: 0 0 16px; font-size: 22px; line-height: 1.3; color: #3B1E0E;">
          Olá, ${safeName}!
        </h1>
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6; color: #543624;">
          Seja muito bem-vindo(a) ao <strong>DuoManos</strong>! Sua conta foi criada e seu progresso de estudos já pode ser acompanhado no aplicativo.
        </p>
        <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #543624;">
          Explore o tradutor com intérpretes 3D, pratique novos sinais no dicionário, use a câmera e mantenha sua sequência diária ativa.
        </p>
        <div style="border-top: 1px solid #EFE5D6; padding-top: 16px; font-size: 14px; color: #6E4B35;">
          Bons estudos!<br />
          <strong style="color: #3B1E0E;">Equipe DuoManos</strong>
        </div>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

let catalogCache: VlibrasCatalogItem[] | null = null;
let catalogSource: 'vlibras-oficial' | 'acervo-local' = 'acervo-local';
let catalogPromise: Promise<VlibrasCatalogItem[]> | null = null;

async function getVlibrasCatalog(): Promise<{
  items: VlibrasCatalogItem[];
  source: 'vlibras-oficial' | 'acervo-local';
}> {
  if (catalogCache) {
    return { items: catalogCache, source: catalogSource };
  }
  if (!catalogPromise) {
    catalogPromise = (async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        const res = await fetch('https://dicionario2-dth.vlibras.gov.br/signs', {
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (res.ok) {
          const json = (await res.json()) as unknown;
          const rawGlosses = parseVlibrasTrie(json);
          if (rawGlosses.length > 100) {
            const formatted = rawGlosses
              .map(formatVlibrasEntry)
              .sort((a, b) => a.word.localeCompare(b.word, 'pt-BR'));
            catalogCache = formatted;
            catalogSource = 'vlibras-oficial';
            return formatted;
          }
        }
      } catch {
        // Fallback cleanly to local base catalog if offline
      } finally {
        catalogPromise = null;
      }
      const fallback = LIBRAS_SIGNS.map((s) => formatVlibrasEntry(s.gloss));
      return fallback;
    })();
  }
  const items = await catalogPromise;
  return { items, source: catalogCache ? catalogSource : 'acervo-local' };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json());

  // Pre-warm the full 23,403-sign VLibras catalog in background
  void getVlibrasCatalog();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'sinaliza-libras' });
  });

  app.post('/api/welcome-email', async (req, res) => {
    const authHeader = req.headers.authorization;
    const match = typeof authHeader === 'string' ? /^Bearer\s+([^\s]+)$/.exec(authHeader) : null;
    if (!match) {
      res.status(401).json({ error: 'Token de autenticação ausente.' });
      return;
    }

    const verifiedUser = await verifyFirebaseIdToken(match[1]);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return;
    }

    const requestedName =
      typeof (req.body as { name?: unknown } | undefined)?.name === 'string'
        ? (req.body as { name: string }).name
        : '';
    const recipientName = requestedName.trim() || verifiedUser.displayName || 'Estudante';
    const { subject, text, html } = buildWelcomeEmailContent(recipientName);

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpPortRaw = Number(process.env.SMTP_PORT || 587);
    const smtpPort = Number.isFinite(smtpPortRaw) && smtpPortRaw > 0 ? smtpPortRaw : 587;
    const fromAddress =
      process.env.WELCOME_EMAIL_FROM?.trim() ||
      (smtpUser ? `Equipe DuoManos <${smtpUser}>` : 'Equipe DuoManos <onboarding@resend.dev>');

    if (resendApiKey) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const upstream = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [verifiedUser.email],
            subject,
            html,
            text,
          }),
          signal: controller.signal,
        });
        if (!upstream.ok) {
          res.status(502).json({ ok: false, sent: false, configured: true });
          return;
        }
        res.json({ ok: true, sent: true, configured: true, provider: 'resend' });
        return;
      } catch {
        res.status(502).json({ ok: false, sent: false, configured: true });
        return;
      } finally {
        clearTimeout(timeout);
      }
    }

    if (smtpHost && smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });
        await transporter.sendMail({
          from: fromAddress,
          to: verifiedUser.email,
          subject,
          text,
          html,
        });
        res.json({ ok: true, sent: true, configured: true, provider: 'smtp' });
        return;
      } catch {
        res.status(502).json({ ok: false, sent: false, configured: true });
        return;
      }
    }

    res.json({ ok: true, sent: false, configured: false });
  });

  // Grouped thematic dictionary categories with related signs
  app.get('/api/vlibras/categories', async (req, res) => {
    const kind = (typeof req.query.kind === 'string' ? req.query.kind : 'all') as
      | 'all'
      | 'curated'
      | VlibrasGlossKind;
    const level = (typeof req.query.level === 'string' ? req.query.level : 'all') as
      | 'all'
      | StudyLevelId;
    const previewLimit = Number(req.query.previewLimit || 8);

    const { items, source } = await getVlibrasCatalog();
    const result = buildDictionaryCategorySections(items, {
      level,
      kind,
      previewLimit,
    });
    res.json({ source, ...result });
  });

  // Full searchable & paginated VLibras catalog (23,403+ signs)
  app.get('/api/vlibras/catalog', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const letter = typeof req.query.letter === 'string' ? req.query.letter : 'all';
    const rawCategory = typeof req.query.category === 'string' ? req.query.category : 'all';
    const category: 'all' | DictionaryCategoryId = VALID_CATEGORY_IDS.has(rawCategory)
      ? (rawCategory as DictionaryCategoryId)
      : 'all';
    const kind = (typeof req.query.kind === 'string' ? req.query.kind : 'all') as
      | 'all'
      | 'curated'
      | VlibrasGlossKind;
    const level = (typeof req.query.level === 'string' ? req.query.level : 'all') as
      | 'all'
      | StudyLevelId;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 36);

    const { items, source } = await getVlibrasCatalog();
    const result = queryVlibrasCatalog(items, { q, letter, category, kind, level, page, limit });
    res.json({ source, ...result });
  });

  // Daily word chosen deterministically from the complete VLibras catalog
  app.get('/api/vlibras/word-of-the-day', async (req, res) => {
    const now = new Date();
    const defaultDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const dateStr = typeof req.query.date === 'string' && req.query.date.trim()
      ? req.query.date.trim()
      : defaultDate;

    const { items, source } = await getVlibrasCatalog();
    const entry = pickDailyVlibrasEntry(items, dateStr);
    res.json({
      source,
      totalCatalogCount: items.length,
      entry,
      sign: catalogItemToSign(entry),
    });
  });

  // Dynamic interactive study deck + quizzes sampled from the full VLibras catalog
  app.get('/api/vlibras/study-deck', async (req, res) => {
    const rawLevel = typeof req.query.level === 'string' ? req.query.level : 'iniciante';
    const level: StudyLevelId =
      rawLevel === 'intermediario' || rawLevel === 'avancado' ? rawLevel : 'iniciante';
    const topic = typeof req.query.topic === 'string' ? req.query.topic : '';
    const seed = typeof req.query.seed === 'string' ? req.query.seed : String(Date.now());
    const count = Number(req.query.count || 5);

    const { items, source } = await getVlibrasCatalog();
    const built = buildDynamicVlibrasStudyModule(items, { level, topic, seed, count });
    res.json({
      source,
      totalCatalogCount: items.length,
      ...built,
    });
  });

  // Server-side proxy to Federal Government VLibras Gloss API
  app.get('/api/vlibras/translate', async (req, res) => {
    const rawText = typeof req.query.text === 'string' ? req.query.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Parâmetro text é obrigatório.' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3200);
      const response = await fetch('https://traducao2.vlibras.gov.br/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/plain, application/json',
        },
        body: JSON.stringify({ text: rawText }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.json({ gloss: null, engine: 'motor-glosa-local' });
        return;
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await response.json()) as { gloss?: string; text?: string };
        const gloss = (data.gloss || data.text || '').trim();
        res.json({ gloss: gloss || null, engine: gloss ? 'vlibras-api' : 'motor-glosa-local' });
      } else {
        const text = (await response.text()).trim();
        res.json({ gloss: text || null, engine: text ? 'vlibras-api' : 'motor-glosa-local' });
      }
    } catch {
      // Graceful fallback to local linguistic gloss engine when offline or unreachable
      res.json({ gloss: null, engine: 'motor-glosa-local' });
    }
  });

  // Same-origin proxy for official VLibras Unity AssetBundles (avoids CORS blocks on upstream redirects)
  app.get('/api/vlibras/bundles/*', async (req, res) => {
    const rawPath = (req.params as Record<string, string>)[0] || '';
    const segments = rawPath.split('/').filter(Boolean);
    if (segments.length === 0 || segments.some((s) => s === '..' || s === '.')) {
      res.status(400).end();
      return;
    }

    const encodedPath = segments.map((s) => encodeURIComponent(s)).join('/');
    const targetUrl = `https://dicionario2-dth.vlibras.gov.br/2018.3.1/WEBGL/${encodedPath}`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const upstream = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).send(buf);
    } catch {
      res.status(502).end();
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (base === 'manifest.webmanifest' || base === 'sw.js' || base === 'registerSW.js') {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: ['.run.app'],
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        const indexHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(url, indexHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Sinaliza Libras server running on http://localhost:${PORT}`);
  });
}

startServer();
