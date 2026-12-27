# Devpost write-up

**Name:** Oxygen
**Tagline:** Your worst thought, fact-checked with your own photos.
**Track:** AI for Social Good
**Built with:** javascript, node.js, transformers.js, onnx, tinyclip, minilm, telegram-bot-api, claude

---

Oxygen is a habit coach for teens. It asks for one tiny task a day, with photo proof. When you say "I can never stay consistent", it checks that against your real record and shows you the photos.

## Inspiration
One day I didn't start my morning ritual. That's the hardest part of my day, and it sets the mood for everything after it. I told myself, "it's fine, I can do this another day." Then I told myself that every other day for a few weeks, and all that time was wasted.

The skip wasn't the problem. What I told myself after was.

Other people say the same thing online: "I can never stay consistent." Photo proof isn't new. Several apps already use it to catch you skipping. We didn't find one that uses it to back you up.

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
Built by Claude (an AI agent), directed by Vivan. The idea, the daily loop, the friend alert, the wins gallery and the atom logo are Vivan's. He also threw out the first look because it felt fake, picked the style, swapped drawings for real photos, and made the texts match the app. Claude suggested the fact check after doing the research, wrote the code and tests, and made the video in code.

**What the AI does:** two small open models run on your own computer, or right in the browser in the demo. TinyCLIP checks photos. MiniLM reads messages by meaning, so "every habit I start dies after 3 days" is understood as the same claim. There's no key and no cost.

**What the AI is not allowed to do:** write a number, pick a verdict, or decide who gets texted. Plain code does that. Send "why" and it lists every day it counted.

## Results
Measured on real photos and messages kept out of tuning. These are small tests.

| | Result |
|---|---|
| Right photo passes first try | 50 of 56 (5 got a retake, 1 refused) |
| Wrong photo gets through | 20 of 476 |
| Finds the right claim in a message | 17 of 20 |
| Fake teens, 30 days each | 1,000 teens, 0 broken safety promises |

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
Even the smallest effort beats doing nothing. I used to think there was no difference between 5 push-ups and none. But 5 push-ups keep you in motion, and that compounds. It's why Oxygen shrinks the task down to "put both feet on the floor" instead of letting the day go.

## What's next
A two-week test with real teens, and a version that runs fully on the phone, so photos never touch a chat service.

## New work
All of this code was written during ForgeHacks. I also work on a separate app called Kronos. Oxygen is a new project and shares no code with it.

Sam and Riley, the people in the video and demo, are made up. The photos are free stock photos, credited in the repo.
