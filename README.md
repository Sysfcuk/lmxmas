# The Princesses of Stroud

*Luna & Moon and the Yule Cat*

A Christmas puzzle platformer for phones, in the spirit of the 1989 *Prince of Persia*. It runs in any modern browser with no build step and no dependencies.

In Iceland they tell of a cat as big as a house, who comes on Christmas Eve for anyone who was given no new clothes. This year he comes to Stroud, home of Stroudwater Scarlet, where every yard of cloth has gone into the toy soldiers' coats. Nobody has made anything for the two princesses, Luna and Moon. They are cats. At eleven o'clock he swallows the last hour of Christmas Eve, so they climb into the clock after it.

## Play

    python3 -m http.server 8123      # then open http://localhost:8123

| | Touch | Keyboard |
|---|---|---|
| Run, or one careful step | hold, or tap, ◀ ▶ | arrows |
| Leap, climb, enter a door | ▲ | up |
| Sit, climb down, creep (with ◀ ▶) | ▼ | down |
| Swat, parry, knock things off ledges | paw | X |
| Rewind time | hold the globe, or drag the tape | Z |
| Swap cats | tap the other cat | C |

## The idea

- **Two tapes, one timeline.** Everything each cat does is recorded. Hold the snow globe to rewind, swap, and the other cat's past plays back beside you. If you change history so that it could no longer happen, the tape breaks there.
- **Luna** (silver) leaps further and can walk on moonbeams. **Moon** (gold) is heavy: she works the bell plates and goes through cracked floors.
- **From Prince of Persia:** one-screen rooms, sixty real minutes that rewinding never gives back, loose floors, spikes, slicing jaws, timed gates, ledge climbing, sword fights you win by parrying, a mirror room, and a last opponent you cannot beat by fighting.

## Files

| | |
|---|---|
| `js/sim.js` | the world, as a pure deterministic step function |
| `js/levels.js` | the thirteen rooms, as text maps |
| `js/demos.js` | the walkthroughs, written by the test bots |
| `js/art.js` | the paper theatre and the cats |
| `js/sound.js` | synthesised music box (public domain carols) and effects |
| `js/game.js` | input, rewinding, drawing order, screens |

## Tests

    node test/bots.js        # a bot finishes every room, in normal and gentle mode (--write updates js/demos.js)
    node test/sim.test.js    # random play never breaks the world; rewinding is exact
    node test/browser.js     # real touches in a real browser (needs Playwright and the server above)
