# Deploy no Cloudflare (Workers + Assets)

1. `npm install`
2. `npx wrangler login`
3. (opcional) e-mail de boas-vindas via Resend:
   `npx wrangler secret put RESEND_API_KEY`
   `npx wrangler secret put WELCOME_EMAIL_FROM`
4. `npm run deploy`

No painel do Firebase: Authentication > Settings > Authorized domains, adicione `duomanos.<sua-conta>.workers.dev` (ou seu domínio).
