# Telegram bot: Travel Data Helper

Commands: `/data 10 medium` (data for a trip), `/phone 15pro eu` (iPhone eSIM check), `/esim fr` (plans link), `/help`.
Answers in Chinese or English (follows the user's Telegram language). Stores nothing.

## Deploy (Cloudflare Workers, free tier)

Quick way: create the bot with @BotFather, then `node setup-bot.mjs` in this folder. It logs in to Cloudflare if needed, asks for the token without showing it, deploys, stores the secrets and sets the webhook.

By hand:

1. Create the bot with [@BotFather](https://t.me/BotFather) → `/newbot` → copy the token.
2. `npx wrangler deploy` (uses `wrangler.toml`), then
   `npx wrangler secret put BOT_TOKEN` and `npx wrangler secret put WEBHOOK_SECRET` (any random string).
3. Point Telegram at it:
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<worker-url>/&secret_token=<WEBHOOK_SECRET>`

MIT licensed.
