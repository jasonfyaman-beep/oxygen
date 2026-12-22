# Set up the real bot (about 10 minutes)

**1. Make the bot (3 min).** In Telegram, search for **@BotFather** (blue check). Send `/newbot`. Pick a name, then a username that ends in `bot`. It gives you a long token. Treat it like a password.

**2. Add the token (1 min).** In the project folder, copy `.env.example` and name the copy `.env`. Paste the token after `TELEGRAM_TOKEN=`.

**3. Turn on the AI (5 min, with a parent).** A parent makes an account at console.anthropic.com, adds a small amount of credit, sets a monthly spending limit, and makes a key. Paste it after `AI_KEY=`. You can skip this step. The bot still works, but it takes photos on trust.

**4. Start it.** Run `npm install` once, then `npm start`. Find your bot in Telegram and send `/start`.

**5. Invite your friend.** The last setup question makes a link. Send it to them. They have to say yes.

**Keep in mind**
- The bot only runs while that window is open and the laptop is awake. If the laptop slept, it asks late instead of blaming you.
- Never share `.env` or put it on GitHub. It's already on the ignore list.
- Telegram's rules say you must be 18 to sign up in the EU, UK or Australia.

# Put the web demo online (Vercel)

1. Import the GitHub repo in Vercel. The settings are already in `vercel.json`.
2. For real AI, add `AI_KEY` under Environment Variables, then redeploy. Set a spending limit on the key first, because anyone with the link can use it. The page also limits each person to 30 AI calls an hour.
