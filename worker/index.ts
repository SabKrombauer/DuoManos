import firebaseConfig from '../firebase-applet-config.json';
import { LIBRAS_SIGNS, type StudyLevelId } from '../src/data/librasSigns';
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
} from '../src/utils/vlibrasCatalog';

// Cloudflare Worker: port of the Express /api routes from server.ts.
// Static files (dist/) and SPA fallback are served by the Workers assets binding.

interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  RESEND_API_KEY?: string;
  WELCOME_EMAIL_FROM?: string;
}

const VALID_CATEGORY_IDS = new Set<string>(DICTIONARY_CATEGORIES.map((c) => c.id));

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extra },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface VerifiedFirebaseUser {
  localId: string;
  email: string;
  displayName?: string;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  const apiKey = firebaseConfig.apiKey?.trim();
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


function str(p: URLSearchParams, key: string, fallback: string): string {
  return p.get(key) ?? fallback;
}

async function handleWelcomeEmail(req: Request, env: Env): Promise<Response> {
  const match = /^Bearer\s+([^\s]+)$/.exec(req.headers.get('authorization') || '');
  if (!match) return json({ error: 'Token de autenticação ausente.' }, 401);

  const verifiedUser = await verifyFirebaseIdToken(match[1]);
  if (!verifiedUser) return json({ error: 'Sessão inválida ou expirada.' }, 401);

  let body: { name?: unknown } = {};
  try {
    body = (await req.json()) as { name?: unknown };
  } catch {
    // empty body is fine
  }
  const requestedName = typeof body?.name === 'string' ? body.name : '';
  const recipientName = requestedName.trim() || verifiedUser.displayName || 'Estudante';
  const { subject, text, html } = buildWelcomeEmailContent(recipientName);

  const resendApiKey = env.RESEND_API_KEY?.trim();
  const fromAddress = env.WELCOME_EMAIL_FROM?.trim() || 'Equipe DuoManos <onboarding@resend.dev>';

  if (!resendApiKey) return json({ ok: true, sent: false, configured: false });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const upstream = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromAddress, to: [verifiedUser.email], subject, html, text }),
      signal: controller.signal,
    });
    if (!upstream.ok) return json({ ok: false, sent: false, configured: true }, 502);
    return json({ ok: true, sent: true, configured: true, provider: 'resend' });
  } catch {
    return json({ ok: false, sent: false, configured: true }, 502);
  } finally {
    clearTimeout(timeout);
  }
}

async function handleApi(req: Request, env: Env, url: URL): Promise<Response | null> {
  const q = url.searchParams;
  const path = url.pathname;

  if (path === '/api/health') return json({ ok: true, service: 'sinaliza-libras' });

  if (path === '/api/welcome-email' && req.method === 'POST') return handleWelcomeEmail(req, env);

  if (req.method !== 'GET') return null;

  if (path === '/api/vlibras/categories') {
    const kind = str(q, 'kind', 'all') as 'all' | 'curated' | VlibrasGlossKind;
    const level = str(q, 'level', 'all') as 'all' | StudyLevelId;
    const previewLimit = Number(q.get('previewLimit') || 8);
    const { items, source } = await getVlibrasCatalog();
    return json({ source, ...buildDictionaryCategorySections(items, { level, kind, previewLimit }) });
  }

  if (path === '/api/vlibras/catalog') {
    const rawCategory = str(q, 'category', 'all');
    const category: 'all' | DictionaryCategoryId = VALID_CATEGORY_IDS.has(rawCategory)
      ? (rawCategory as DictionaryCategoryId)
      : 'all';
    const { items, source } = await getVlibrasCatalog();
    const result = queryVlibrasCatalog(items, {
      q: str(q, 'q', ''),
      letter: str(q, 'letter', 'all'),
      category,
      kind: str(q, 'kind', 'all') as 'all' | 'curated' | VlibrasGlossKind,
      level: str(q, 'level', 'all') as 'all' | StudyLevelId,
      page: Number(q.get('page') || 1),
      limit: Number(q.get('limit') || 36),
    });
    return json({ source, ...result });
  }

  if (path === '/api/vlibras/word-of-the-day') {
    const now = new Date();
    const defaultDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const dateStr = q.get('date')?.trim() || defaultDate;
    const { items, source } = await getVlibrasCatalog();
    const entry = pickDailyVlibrasEntry(items, dateStr);
    return json({ source, totalCatalogCount: items.length, entry, sign: catalogItemToSign(entry) });
  }

  if (path === '/api/vlibras/study-deck') {
    const rawLevel = str(q, 'level', 'iniciante');
    const level: StudyLevelId =
      rawLevel === 'intermediario' || rawLevel === 'avancado' ? rawLevel : 'iniciante';
    const { items, source } = await getVlibrasCatalog();
    const built = buildDynamicVlibrasStudyModule(items, {
      level,
      topic: str(q, 'topic', ''),
      seed: str(q, 'seed', String(Date.now())),
      count: Number(q.get('count') || 5),
    });
    return json({ source, totalCatalogCount: items.length, ...built });
  }

  if (path === '/api/vlibras/translate') {
    const rawText = (q.get('text') || '').trim();
    if (!rawText) return json({ error: 'Parâmetro text é obrigatório.' }, 400);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3200);
      const response = await fetch('https://traducao2.vlibras.gov.br/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/plain, application/json' },
        body: JSON.stringify({ text: rawText }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!response.ok) return json({ gloss: null, engine: 'motor-glosa-local' });
      const contentType = response.headers.get('content-type') || '';
      let gloss = '';
      if (contentType.includes('application/json')) {
        const data = (await response.json()) as { gloss?: string; text?: string };
        gloss = (data.gloss || data.text || '').trim();
      } else {
        gloss = (await response.text()).trim();
      }
      return json({ gloss: gloss || null, engine: gloss ? 'vlibras-api' : 'motor-glosa-local' });
    } catch {
      return json({ gloss: null, engine: 'motor-glosa-local' });
    }
  }

  if (path.startsWith('/api/vlibras/bundles/')) {
    const segments = path
      .slice('/api/vlibras/bundles/'.length)
      .split('/')
      .filter(Boolean)
      .map((s) => decodeURIComponent(s));
    if (segments.length === 0 || segments.some((s) => s === '..' || s === '.')) {
      return new Response(null, { status: 400 });
    }
    const targetUrl = `https://dicionario2-dth.vlibras.gov.br/2018.3.1/WEBGL/${segments
      .map((s) => encodeURIComponent(s))
      .join('/')}`;
    try {
      const upstream = await fetch(targetUrl, {
        redirect: 'follow',
        cf: { cacheEverything: true, cacheTtl: 86400 },
      } as RequestInit);
      if (!upstream.ok) return new Response(null, { status: upstream.status });
      return new Response(upstream.body, {
        status: 200,
        headers: {
          'Content-Type': upstream.headers.get('content-type') || 'application/octet-stream',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    } catch {
      return new Response(null, { status: 502 });
    }
  }

  return null;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      const res = await handleApi(req, env, url);
      return res ?? json({ error: 'Not found' }, 404);
    }
    return env.ASSETS.fetch(req);
  },
};
