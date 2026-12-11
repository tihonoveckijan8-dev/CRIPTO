# CRIPTO Telegram Mini App setup

The Telegram sign-in flow is deployed, but it stays disabled until a bot is created and its server-side secrets are configured.

## 1. Create the bot

1. Open [@BotFather](https://t.me/BotFather) in Telegram and run `/newbot`.
2. Choose a display name and a unique bot username.
3. Keep the bot token private. Do not paste it into GitHub, website code, or a public chat.

## 2. Configure the Mini App

In BotFather, configure the bot's Main Mini App (or Menu Button) and use this URL:

`https://tihonoveckijan8-dev.github.io/CRIPTO/`

The app must be opened from Telegram so Telegram can provide signed `initData`.

## 3. Add Supabase Edge Function secrets

Open Supabase Dashboard → Project Settings → Edge Functions → Secrets and add:

- `TELEGRAM_BOT_TOKEN` — the token issued by BotFather.
- `TELEGRAM_LOGIN_SECRET` — a separate random secret of at least 32 characters. Keep it stable; changing it will prevent existing Telegram users from signing in with their existing synthetic Supabase credentials.

The project-provided `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`) are read by the Edge Function automatically.

## 4. How sign-in works

- Telegram's signed `initData` is validated on the server, including its age.
- The numeric Telegram user ID is the permanent identity key.
- The Telegram username is used only as a display/game nickname; it can be changed or absent.
- A private `telegram_accounts` table maps Telegram identities to Supabase Auth users.
- The browser receives a normal Supabase Auth session. No bot token or service-role key is sent to the browser.

## 5. Test

Open the bot in Telegram and launch the Mini App. The first launch creates a CRIPTO account and a server wallet using the existing user-created trigger; later launches sign into the same account.

Email-based sign-in remains available outside Telegram. Existing email accounts are not automatically merged with Telegram identities; link them before switching accounts if they already contain progress.
