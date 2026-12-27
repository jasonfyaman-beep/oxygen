# What was tested, and what wasn't

Dec 24, 2026. Tests marked "real models" ran the actual AI in a desktop browser on a normal laptop.

## Photos (real models)

156 free-license photos from Wikimedia Commons and Openverse, labelled by eye by Claude. Half were used to pick the cutoffs. The other half is the score below. Every photo was also tried against the tasks it does **not** match, which is where the "wrong" count comes from.

| Test half | Passed | Asked for a retake | Refused |
|---|---|---|---|
| Right photo (56) | 50 | 5 | 1 |
| Wrong photo (476 tries) | 20 | 72 | 384 |

- About 0.1 seconds per photo. A bigger model (CLIP B/16) took about 0.65 seconds and wasn't clearly better.
- Weakest task: clear desk. Several messy desks passed.
- Some "wrong" passes are fair. A photo of shoes on a sidewalk also counts as being outside.
- Not tested, so the AI can never refuse them: habits you type yourself, trash, open windows, "pull the blanket flat".

The 11 stock photos used as Sam's record were run through the same model: all 11 pass (0.85 to 0.999, needs 0.7). They were picked for the demo, so they aren't part of the score above.

## Messages (real models)

90 short messages written by Claude to sound like teens. 34 to tune, 56 to score.

- **Claims:** 17 of 20 matched the right claim. One of the other 26 everyday messages was wrongly read as a claim ("i want to quit this stupid game").
- **Danger, model alone:** 7 of 10 caught, with 1 false alarm. That's not good enough, so word rules were added for the 3 it missed. Rules and model now both run, and either can stop everything. We have no fresh score for the two together.
- Messages written by an AI are not messages from teens. Treat these scores as a rough guide.

## The app

| Test | Result |
|---|---|
| Automatic tests | 62 of 62 pass |
| Fake teens: 1,000 of them, 30 days each | 136,774 messages, 4,406 fact checks, 0 broken promises |
| Every fact check in that run was recounted a second way | all matched |
| Broke the code on purpose in 8 ways | tests caught all 8 |
| Demo page at 3 screen sizes | no errors, no sideways scroll |

The fake teens check these promises after every message: never first at night or in school, never to a friend who hasn't said yes, never a private detail to the friend, never a task after a serious message, never an unchecked photo as proof, never "not true" when the count is under half.

## Problems found and fixed

- The same-photo check matched a bed photographed on another day in 34 of 150 computer-made tests. Now 0 of 150.
- After a serious message, call-outs came back too fast. Now there are three gentle days.
- The model missed 3 of 10 serious messages. Now hard rules catch those kinds too.

## Not tested yet

- Photos outside the browser. On a real Windows PC the install, the first 50 tests and the message AI worked, but no photo has been checked there yet.
- Real Telegram. The tests use a pretend server that follows Telegram's rules.
- The app inside Telegram on a phone, and the Cloudflare link that makes it possible. The app itself was tested in a normal browser at phone size, with the real bot code behind it.
- The AI inside the Telegram bot during a real chat.
- The whole demo page with real AI switched on. The AI code was tested in a real browser by itself.
- Real teens. Nobody has used this for a week.
