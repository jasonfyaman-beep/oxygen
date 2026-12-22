# Oxygen

**An AI that keeps teens consistent on their worst days.** If you skip your habit, it calls you out, asks for one tiny action, and tells a friend.

![How Oxygen works](docs/architecture.png)

## What it does

1. It texts first every morning with one task: "Make your bed. Send me a photo."
2. You send a photo. The AI checks it.
3. If you skip, you get a blunt call-out and a **smaller** task: "Put both feet on the floor. Photo."
4. Still nothing? Your friend hears "Sam skipped today" and can send you one line. The deal you made kicks in.
5. Say "bad day" and it shrinks to the tiniest step, then shows you a photo from another bad day you got through.
6. Come back late and it still counts. Your friend hears that too.

**Why an atom?** Oxygen has 6 outer electrons and needs 8 to be stable, so it bonds. Your week has 6 spots only you can fill (one day off is built in) and 2 spots only a friend can fill. You can't finish it alone.

## Try it

You need [Node](https://nodejs.org) 20.12 or newer.

```
npm install
npm run demo      # web demo at http://localhost:4321, no keys needed
npm start         # the real Telegram bot (see docs/SETUP.md)
```

The web demo and the bot run the **same engine**. In the demo, the drawn pictures have preset answers. Photos you upload go to the real AI when it's turned on.

## How it uses AI

The AI has four small jobs: check a photo, read a message, write a call-out, and split a habit into three sizes. It never decides what happens next. Every answer is checked first:

| If the AI... | Oxygen... |
|---|---|
| isn't sure about a photo (under 60%) | asks for one retake, then takes your word |
| writes an insult, a link, or forgets the task | throws the line out and uses its own |
| misses a dangerous message | still stops, because plain rules check too |
| is slow, down, or answers junk | keeps going on its own rules |
| sees a private photo | deletes it from the chat and saves nothing |

The default model is Claude Haiku 5.5 (`claude-haiku-5-5`). Swapping AI companies means changing one function in `src/core/ai.js`. Google's Gemini API isn't offered because its terms ban users under 18 and apps they're likely to use.

## Safety

- **If a message sounds serious, everything stops.** No tasks, no call-outs, no friend alert. It gives 988 and 911 and asks the teen to tell an adult. After "START", the next three days are gentle: tiny tasks, no call-outs, no alerts.
- **Consequences can cost fun, not health.** Food, sleep, heat, medicine, pain, exercise, money and people are blocked.
- **The friend has to say yes**, can stop any time, and never sees photos, tasks or reasons.
- **It never texts first** from 10:30 PM to 6:30 AM or during school hours.
- **Saved data is encrypted**, and "FORGET ME" deletes it.

## Testing

```
npm test          # 39 tests, including the real bot talking to a pretend Telegram server
npm run sim       # 1,000 fake teens living 30 days each, checking every message
npm run eval      # scores the real AI on your own photos (needs a key)
```

Results and known limits are in [docs/TESTING.md](docs/TESTING.md).

## What's in here

```
src/core/   the engine, safety rules, AI prompts, photo checks (no outside code)
src/bot/    Telegram connection and encrypted storage
web/        the demo page          api/   the demo's AI doorway (keeps the key hidden)
test/       tests, fake teens, pretend Telegram
```

## Credits

Built by Claude (an AI agent), directed by Vivan, for ForgeHacks December 2026. All code was written during the event. Uses [jpeg-js](https://github.com/jpeg-js/jpeg-js) and the [Oxygen typeface](https://fonts.google.com/specimen/Oxygen) (SIL Open Font License). MIT license.
