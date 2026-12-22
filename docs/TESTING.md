# What was tested, and what wasn't

## Tested in a sandbox (Dec 21, 2026)

| Test | Result |
|---|---|
| Automatic tests | 39 of 39 pass |
| Fake teens: 1,000 of them, 30 days each | 126,935 messages, 0 broken promises |
| Real bot program against a pretend Telegram server | Setup, friend joining, skip, alert, comeback, restart, rate limits, all pass |
| Demo page at 3 screen sizes | No errors, no sideways scroll |

The fake teens come in five styles (steady, shaky, struggling, ghost, chaotic) across four time zones. After every message the test checks: never first at night or in school, never to a friend who hasn't said yes, never two alerts in a day, never a private detail to the friend, never a task or call-out after a serious message.

**Can the tests catch bugs?** We broke the code on purpose in 7 ways. The tests caught 6. The seventh did no harm, because a second lock blocked the messages anyway.

## Problems the testing found, now fixed

- **It could call an honest teen a cheater.** The first same-photo check matched a bed photographed from nearly the same spot on another day in 34 of 150 tries. A sharper fingerprint brought that to 0 of 150, and it still caught all 150 normal re-sent copies. (These were computer-made scenes, not real photos.)
- **It came back too hard.** After a serious message, sending START put call-outs back on right away. Now there are three gentle days first.

## Not tested yet

- **The real AI on real photos.** No key was available in the sandbox. Run `npm run eval` and put the score here.
- **Real Telegram.** The pretend server follows Telegram's rules, but it isn't Telegram.
- **Real teens.** Nobody has used this for a week yet. We make no claim that it changes habits.
- The danger rules use word patterns in English. They will miss things. That is why the AI checks too, and why the bot says it isn't enough.
