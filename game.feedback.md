# Notes on the game

Written by the draum dev page: each note is pinned to a node (or the game) at a moment of play, with a screenshot
and the recording up to that moment. See it with `draum see --replay note:<n>`.
Close a note once it is dealt with: `draum feedback --done <n> --reply "what changed"`.

## #1 · done · "Cafe/Room" · 2026-12-13 00:37

At 10.23 s (tick 614), point (3.66, 0.66, 0.18). Screenshot: .draum/feedback/note-1.png Recording: .draum/feedback/note-1.json

Z fighting on the edge of this table. Dark brown band running diagnally (ne to sw) chimmers

> reply: Counter end caps now top out inside the slab's thickness — no coplanar faces at the edge, the shimmer band is gone (verified with a close-up camera).

## #2 · done · "Cafe/Steam" · 2026-12-13 00:39

At 46.93 s (tick 2816), point (-0.83, 0.87, -0.85). Screenshot: .draum/feedback/note-2.png Recording: .draum/feedback/note-2.json

Cup stuck sideways on restart after failure.

> reply: reset() now zeroes the node rotation the death topple writes; after a retry Cuppa stands back up. A playtest locks it.

## #3 · done · "game" · 2026-12-13 00:42

At 21.08 s (tick 1265). Screenshot: .draum/feedback/note-3.png Recording: .draum/feedback/note-3.json

fwd and back controls are reversed

> reply: W / up-arrow and stick-up now step into the screen (away from the counter, toward the urn); S / down steps toward it. Title-card wording updated; playtest locks it.

## #4 · done · "Cafe/Cuppa" · 2026-12-13 00:43

At 40.53 s (tick 2432), point (2.18, 0.79, -0.17). Screenshot: .draum/feedback/note-4.png Recording: .draum/feedback/note-4.json

HArd to tell how much coffee customer needs, cup always looks empty

> reply: Customer cups are glass with an emissive coffee column and surface disc, 30% bigger; the green target ring pulses once the cup is serveable; and the hint now shows live fill numbers (48 / 76).

## #5 · open · "Cafe/Room" · 2026-12-13 00:52

At 3.68 s (tick 221), point (-3.47, 0.36, 0.45). Screenshot: .draum/feedback/note-5.png Recording: .draum/feedback/note-5.json

z fighting on tabletop edge andl eft most table leg now.

## #6 · open · "game" · 2026-12-13 00:53

At 5.43 s (tick 326). Screenshot: .draum/feedback/note-6.png Recording: .draum/feedback/note-6.json

Need to be able to fill more foffee from our cup. currently we can do about 1.25 cups or so, which makes the game near impossible. Give us about 2x that capacity so we have more room for error and fun.
