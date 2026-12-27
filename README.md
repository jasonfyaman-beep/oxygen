# Oxygen

**Your worst thought, fact-checked.** Oxygen is a habit coach for teens. It asks for one tiny task a day, with photo proof. When you say "I can never stay consistent", it checks that against your real record and shows you the photos.

**[Try the demo](https://jasonfyaman-beep.github.io/oxygen/)** · **[Watch the video](https://youtu.be/vtsxJueN5Yo)** (2:39)

![The fact check: 13 of 15 days, not true](docs/screenshot.jpg)

## The idea

Plenty of apps already use photo proof to catch you skipping. Oxygen keeps the proof for a different reason: on a bad day, people say things about themselves that their own record says are wrong.

```
Sam:     i can never stay consistent
Oxygen:  The record: you did it 13 of 15 days. 12 with a photo I checked, 1 on your word.
         Not true.
         [photo] Tue, Dec 15. You told me "failed my chem test, today sucks". You did it anyway.
         And this is from you, on a good day: "bro just stand up. you always feel better after"
         So, today. Just the tiny one: put both feet on the floor.
```

If the thought is true, it says so. One day out of fifteen gets "right now, that's mostly true. It's a number, not a personality." That's why it's worth believing when it says you're wrong.

## The daily loop

1. **Morning ask.** One task, one photo.
2. **Photo check.** AI on your own device looks at it.
3. **Call-out.** Skip, and it says so, then offers a smaller task.
4. **Friend alert.** Still nothing? A friend who agreed to help hears "skipped", never why. They can send you one line.
5. **Comeback.** Late still counts, and your friend hears that too.

Your week is drawn as an oxygen atom. You fill 6 spots. A friend fills the last 2. You can't finish it alone.

## It texts you, and it opens

Oxygen lives in Telegram, so it can text first. The big messages arrive as designed cards: the morning ask, the fact check and the win.

![The three cards Oxygen texts](docs/cards.jpg)

The same bot also opens as an app with your chat, every day it counted, and your wins. It's one conversation and one record. Type in either place.

![The Oxygen app: chat, days and wins](docs/app.jpg)

## Try it

You need [Node](https://nodejs.org) 20.12 or newer. No keys, no accounts, no cost.

```
npm install
npm run demo      # web demo at http://localhost:4321
npm start         # the real Telegram bot (see docs/SETUP.md)
```

In the demo, Sam and Riley are made up and the photos are stock, with preset answers. Sam's phone is the real app screen, running the real engine. Press **Turn on real AI** to load the models (47 MB, once). Then every photo and message is read on your device.

## What the AI does, and what it doesn't

| Job | Who does it |
|---|---|
| What's in this photo? | AI: TinyCLIP, compared to a list of descriptions |
| Is this message a claim, a bad mood, or an excuse? | Word rules first, then AI: MiniLM, by meaning |
| Is this person in danger? | Word rules **and** AI. Either one can stop everything. |
| How many days, which photos, what verdict | Plain code. The AI never writes a number. |
| What to say, when to say it, who hears it | Plain code |

- **Show your work:** send "why" and it lists every day it counted.
- **Only checked photos are proof.** If the AI couldn't tell, the day counts, but the photo is never used as evidence.
- **Unsure means ask, not accuse.** Below 70% sure, it asks for one retake, then takes your word.

![How Oxygen works](docs/architecture.png)

## Results

Measured on real models, on photos and messages kept out of tuning. Details and limits are in [docs/TESTING.md](docs/TESTING.md).

| | Result |
|---|---|
| Right photo passes on the first try | 50 of 56 (5 more got a retake, 1 was refused) |
| Wrong photo gets through | 20 of 476 |
| Finds the right claim in a message | 17 of 20 |
| Speed per photo, on a laptop | about 0.1 seconds |
| Automatic tests | 59 pass |

## Safety

- If a message sounds serious, tasks, call-outs and alerts all stop. It gives 988 and 911 and asks the teen to tell an adult. The three days after are gentle.
- A consequence can cost fun, not food, sleep, heat, medicine, money or people.
- The friend must say yes first and can stop any time.
- It never texts first at night or during school.
- In the web demo, photos stay on your device. The bot uses Telegram, so those photos pass through Telegram. Saved data is encrypted, including the last 60 chat lines the app shows. A message that sounds serious is never saved.
- The app only answers people Telegram vouches for, or a private link made on your own computer. By default it can't be reached from outside that computer.

## What's in here

```
src/core/   the engine, fact check, safety rules, on-device AI
src/bot/    Telegram, the designed cards, the app's server, encrypted storage
web/        the demo page and the app (phone.js is the same screen in both)
test/       tests, 1,000 fake teens, a pretend Telegram
film/       the demo video, made entirely in code (open film/film.html#play)
```

## Credits

Built by Claude (an AI agent), directed by Vivan, for ForgeHacks December 2026. All code was written during the event. Models: [TinyCLIP](https://huggingface.co/onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX) (MIT) and [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) (Apache 2.0), run with [transformers.js](https://github.com/huggingface/transformers.js). Also uses [jpeg-js](https://github.com/jpeg-js/jpeg-js) (BSD) and [resvg-js](https://github.com/thx/resvg-js) (MPL 2.0). MIT license.

Photos are free stock photos of strangers' rooms and shoes, not of any user. From [Unsplash](https://unsplash.com/license): beds by [Slaapwijsheid.nl](https://unsplash.com/@slaapwijsheid), blue sneakers by [@nevenkrcmarek](https://unsplash.com/photos/iKvcOaETrV8), black sneakers by [@giorgiotrovato](https://unsplash.com/photos/aSQzmbqRGno), desk by [@fredmarriage](https://unsplash.com/photos/vSchPA-YA_A), and in the video a glass by [@manuschwendener](https://unsplash.com/photos/zFEY4DP4h6c), a book by [@stacysuxx](https://unsplash.com/photos/0cjgdSjns20) and a clock by [@anastasiiachepinska](https://unsplash.com/photos/UjF6pCwfwZw). Messy room by [Henrique Pinto](https://www.flickr.com/photos/henriquev/137290914/) (public domain, CC0).

Font: Geist (SIL Open Font License). Icons in the video: Lucide (ISC). Click sounds: Kenney (CC0). The music and all other sounds were made in code. The video's style is inspired by [Tim Kochjar's Tables video](https://x.com/timkochjar/status/2092278549679886507).
