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

## #5 · done · "Cafe/Room" · 2026-12-13 00:52

At 3.68 s (tick 221), point (-3.47, 0.36, 0.45). Screenshot: .draum/feedback/note-5.png Recording: .draum/feedback/note-5.json

z fighting on tabletop edge andl eft most table leg now.

> reply: Rebuilt the counter corner so no two faces share a plane: panel stands 1cm proud of the stone lip and is inset 2cm at each end, slats keep their relief, end caps recessed in front and sunk inside the slab. Verified with a close-up camera and your own frames — the tabletop edge and the left leg are clean.

## #6 · done · "game" · 2026-12-13 00:53

At 5.43 s (tick 326). Screenshot: .draum/feedback/note-6.png Recording: .draum/feedback/note-6.json

Need to be able to fill more foffee from our cup. currently we can do about 1.25 cups or so, which makes the game near impossible. Give us about 2x that capacity so we have more room for error and fun.

> reply: Tank doubled: hpMax 100 to 200, start 92 to 180, so ~2.5 cups of headroom before the first brew (was ~1.25). One good green catch still roughly fills the tank (trickle + bonus scaled to match), and the brew/dry hints and worried mood now scale with tank size instead of fixed numbers.

## #7 · done · "game" · 2026-12-13 01:09

At 313.28 s (tick 18797). Screenshot: .draum/feedback/note-7.png Recording: .draum/feedback/note-7.json

add a sprint, and pour 30% faster

> reply: Sprint shipped (Shift / right trigger, 1.65x); pour rate left as-is per your call — closed as done.

## #8 · done · "Cafe/Steam" · 2026-12-13 01:58

At 1225.35 s (tick 73521), point (0.04, 1.18, 0.19). Screenshot: .draum/feedback/note-9.png Recording: .draum/feedback/note-9.json

can we try particles for the pouring liquid for the urn and into customers cups instead of this?


## #9 · undefined · "Cafe" · 2026-12-13 02:42


Ears of trophy are rotating at a different rate. Actually, it looks like the ears are anchord in fram, and the trophy and it's base are rotating along with the camera. this is weird.

> reply: Pour and brew streams are particles now: each droplet is aimed along the spout-to-mouth segment every tick (speed = length / lifetime), so the stream lands exactly in the cup; splash bursts and wobble stay. Rate switches on/off with the pour. Tunables live on ShiftManager: STREAM_LIFE, rate 85/95, size, spread.

## #9 · done · "Cafe" · 2026-12-13 02:45

At 128.63 s (tick 7718), point (0.01, 1, -0.02). Screenshot: .draum/feedback/note-9.png Recording: .draum/feedback/note-9.json

Ears of trophy are rotating at a different rate. Actually, it looks like the ears are anchord in fram, and the trophy and it's base are rotating along with the camera. this is weird.

> reply: Removed the trophy's self-spin. It rotated at 0.55 rad/s while the ceremony camera orbited at 0.42 rad/s — two similar rotations beating against each other made parts look anchored while others seemed to carry the camera. Now one motion source: the camera orbits a still trophy; the engraved plate faces the orbit's starting side.

## #10 · done · "Cafe" · 2026-12-13 02:46

At 144.68 s (tick 8681), point (-0.04, 0.98, -0.03). Screenshot: .draum/feedback/note-10.png Recording: .draum/feedback/note-10.json

see weird rotation.

> reply: Same root cause as #9: the double rotation (trophy spin + camera orbit). Fixed by the same change — the trophy stands still and the camera circles it, so handles, base and plate always agree.
