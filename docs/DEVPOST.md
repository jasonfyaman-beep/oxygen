# Devpost draft

**Name:** Oxygen
**Tagline:** Your worst thought, fact-checked with your own photos.
**Track:** AI for Social Good
**Video link:** [YouTube, public, under 3 minutes]
**Repo link:** [public GitHub repo]
**Demo link:** [Vercel link]
**Pictures to upload:** the numbered Devpost pictures
**Built with:** javascript, node.js, transformers.js, onnx, tinyclip, minilm, telegram-bot-api, claude

Anything in [brackets] is yours. Don't submit with brackets left.

---

Oxygen is a habit coach for teens. It asks for one tiny task a day, with photo proof. When you say "I can never stay consistent", it checks that against your real record and shows you the photos.

## Inspiration
[2 or 3 sentences in your own words. A real day you skipped, and what you told yourself after.]

I looked at what people say online about staying consistent. The same sentence kept coming up: "I can never stay consistent." I also found that photo proof isn't new. Several apps already use it to catch you skipping. None I found use it to back you up.

## What it does
- **Every morning:** one task, one photo. AI checks it.
- **If you skip:** a blunt call-out and a smaller task, down to "put both feet on the floor." Then a friend who said yes hears that you skipped, never why.
- **If you turn on yourself:** it runs a fact check. It counts your days, shows photos that passed the check, and gives a verdict. Then it reads you a line you wrote to yourself on a good day.
- **If the thought is true, it says so.** One day out of 15 gets "right now, that's mostly true. It's a number, not a personality."

**It texts you, and it opens.** Oxygen lives in Telegram, so it can text first. The big messages arrive as designed cards, and the same bot opens as a small app with your chat, your days and your wins.

Your week is an oxygen atom. Oxygen has 6 outer electrons and needs 8 to be stable. You fill 6. A friend fills 2.

## Who it's for
Teens who do fine until one missed day turns into "I always quit."

## Why it matters
In a well-known habit study from University College London, missing one day didn't significantly hurt the habit. What hurts is quitting after the miss. Oxygen goes after that moment: the thought that turns one bad day into giving up. It's free, needs no account beyond a chat app, and in the web demo the photos stay on your device.

## How it was built
Built by Claude (an AI agent), directed by Vivan. The idea, the daily loop, the friend alert, the wins gallery and the atom logo are Vivan's. [Add the calls you made this week.] Claude suggested the fact check after doing the research, and wrote the code and tests.

**What the AI does:** two small open models run on the user's own device. TinyCLIP checks photos. MiniLM reads messages by meaning, so "every habit I start dies after 3 days" is understood as the same claim. There's no key and no cost.

**What the AI is not allowed to do:** write a number, pick a verdict, or decide who gets texted. Plain code does that. Send "why" and it lists every day it counted.

## Results
Measured on real photos and messages kept out of tuning. These are small tests.

| | Result |
|---|---|
| Right photo passes first try | 50 of 56 (5 got a retake, 1 refused) |
| Wrong photo gets through | 20 of 476 |
| Finds the right claim in a message | 17 of 20 |
| Fake teens, 30 days each | 1,000 teens, 0 broken safety promises |

[What happened when you used it yourself. Real days and real numbers only.]

## Challenges
- **Being kind without lying.** A coach that always says "you're doing great" is useless as evidence. So it tells you when you're right.
- **Not calling honest people liars.** If the AI can't tell from two photos, the day counts. But that photo is never used as proof.
- **Safety.** In testing, the small model missed 3 of 10 serious messages. So hard-coded rules check first, and either one can stop everything.

## What doesn't work yet
- No real teens have tested it yet. The friend alert has only been tested with made-up users. We don't claim it changes habits.
- It's worst at telling a clean desk from a messy one.
- It reads English only, and it will miss some serious messages. It says it's an AI and points to 988 and a trusted adult.
- The bot runs from a laptop that has to stay on.
- The app has only been tested in a normal browser with a pretend Telegram, not inside the real one yet.

## What I learned
[Yours. One honest thing.]

## What's next
A two-week test with real teens, and a version that runs fully on the phone, so photos never touch a chat service.

## New work
All of this code was written during ForgeHacks. [If it's still true: "I also work on a separate habit app. Oxygen is a new project and shares no code with it."]
