# Devpost draft

**Name:** Oxygen
**Tagline:** An AI that keeps teens consistent on their worst days.
**Track:** AI for Social Good
**Built with:** claude, node.js, javascript, telegram-bot-api, vercel

Anything in [brackets] is yours to fill in. Don't submit with brackets left.

## Inspiration
[2 or 3 sentences, your own words: a real morning you skipped, and what would have helped.] Most habit apps are built for good days. Miss once and your streak is gone, so you quit. We built one for the worst day.

## What it does
Oxygen texts you first with one tiny task. You send a photo and the AI checks it. If you skip, it calls you out and makes the task smaller, down to "put both feet on the floor." If you still skip, a friend who agreed to help hears that you skipped, but never why. When you say it's a bad day, it sends back a photo from another bad day you got through.

Your week is drawn as an oxygen atom. Oxygen has 6 outer electrons and needs 8 to be stable. You fill 6. A friend fills 2. You can't finish it alone.

## Who it's for
Teens who do fine until one bad day breaks the habit.

## How we built it
Built by Claude (an AI agent), directed by Vivan. Vivan came up with the idea, the core loop, the friend alert, the wins gallery and the atom logo, and made the product calls. Claude wrote the code and tests.

The bot runs on Telegram with Node. One engine file runs the bot, the web demo and the tests. Claude Haiku 5.5 has four jobs: check a photo, read a message, write a call-out, and split a habit into three sizes. Every answer is checked before it's used. If the AI is unsure, rude, slow or offline, plain rules take over.

## Challenges
**Being blunt without being cruel.** Call-outs go after the skip, never the person, and every AI line is checked before it sends.
**Not calling honest people liars.** Our first same-photo check flagged the same bed on a different day in 34 of 150 computer-made tests. We fixed it to 0 of 150. If two photos are unclear, Oxygen takes your word.
**Knowing when to stop.** If a message sounds serious, every task and alert stops, and it points to 988 and a trusted adult.

## Accomplishments
39 automatic tests pass. 1,000 fake teens lived 30 days each, and none of the 126,935 messages broke a safety promise.
[Real AI score from `npm run eval`.] [What happened when your friend tried it. Real numbers only.]

## What we learned
[Yours. One honest thing.]

## What's next
A real test with more teens, and photo checks that run on the phone so pictures never leave it.

## New work note
All of this code was written during ForgeHacks. [You also work on a separate habit app. Judges could find it, so say it here in one line: "I also work on a separate accountability app. Oxygen is a new project and shares no code with it."]
