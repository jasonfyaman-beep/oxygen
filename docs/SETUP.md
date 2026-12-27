# Set up the real bot (about 5 minutes, free)

**1. Make the bot.** In Telegram, search for **@BotFather** (blue check). Send `/newbot`. Pick a name, then a username that ends in `bot`. It gives you a long token. Treat it like a password.

**2. Start it.** On Windows, double-click `Start Oxygen.bat`. It installs what it needs, asks for the token once, checks it, and starts the bot. The first start downloads the free AI (about 50 MB). On Mac or Linux: `npm install`, `node scripts/setup.js`, `npm start`.

**3. Say hi.** Open your bot in Telegram and press Start.

**4. Open the app.** Setup asks if you want it inside Telegram.
- **No:** it opens on this computer only. After you finish setup in the chat, restart Oxygen and its window shows your private link.
- **Yes:** you get an **Open Oxygen** button in the chat. Telegram needs a secure web address for that, so Oxygen runs Cloudflare's free tunnel tool. It downloads once, needs no account, and makes a random address that works only while Oxygen runs. Everyone who isn't signed in through Telegram gets nothing. To change your mind, add or remove `APP=phone` in `.env`.

**5. Invite your friend.** The last setup question makes a link. Send it to them. They have to say yes. Going solo? Send SKIP and everything else still works.

**Keep in mind**
- The bot only runs while that window is open and the laptop is awake. If it slept, it asks late instead of blaming you.
- Never share `.env` or put it on GitHub. It's already on the ignore list.
- Telegram says you must be 18 to sign up in the EU, UK or Australia.
- The fact check needs 4 days on record before it will judge "I never stay consistent". Before that it says it's too early. That's on purpose.

# Put the web demo online (Vercel, free)

Import the GitHub repo in Vercel and press Deploy. The settings are in `vercel.json`. There are no keys to add.
