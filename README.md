# The Princesses of Stroud

*The Quest for the Golden Poop*

A Christmas puzzle platformer for phones, in the spirit of the 1989 *Prince of Persia*. It runs in any modern browser with no build step and no dependencies.

The princesses Luna and Moon are known at home as the poops. The Golden Poop goes every Christmas Eve to the best poop of the year. This year the Yule Cat, a cat as big as a house, has come to Stroud, put the Golden Poop on as a hat, and swallowed the last hour before midnight, clock and all. So they climb in after it.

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

Game controllers work too: stick or d-pad, A leap, X paw, Y swap, shoulder buttons rewind.

## The idea

- **Two tapes, one timeline.** Everything each cat does is recorded. Hold the snow globe to rewind, swap, and the other cat's past plays back beside you. If you change history so that it could no longer happen, the tape breaks there.
- **Luna** (silver) leaps further and can walk on moonbeams. **Moon** (gold) is heavy: she works the bell plates and goes through cracked floors.
- **From Prince of Persia:** one-screen rooms, sixty real minutes that rewinding never gives back, loose floors, spikes, slicing jaws, timed gates, ledge climbing, sword fights you win by parrying, a mirror room, and a last opponent you cannot beat by fighting.

- **The five valleys** open after hour IV: ice, loom belts and wool bales.
- **The toy box:** a room with a twist every day, a room builder with share codes, hats won with crowns, an album, a postcard, and a code that moves your progress to another phone.

## Files

| | |
|---|---|
| `js/sim.js` | the world, as a pure deterministic step function |
| `js/levels.js` | the eighteen rooms, as text maps |
| `js/demos.js` | the walkthroughs, written by the test bots |
| `js/art.js` | the paper theatre and the cats |
| `js/sound.js` | synthesised music box (public domain carols) and effects |
| `js/code.js` | rooms people build, and their share codes |
| `js/toybox.js` | tonight's room, builder, wardrobe, album, progress codes |
| `js/game.js` | input, rewinding, drawing order, screens |

## Tests

    node test/bots.js        # a bot finishes every room, in normal and gentle mode (--write updates js/demos.js)
    node test/sim.test.js    # random play never breaks the world; rewinding is exact; every room also works mirrored; room codes round-trip
    node test/traps.js      # finds places a cat can get into but never out of
    node test/browser.js     # real touches in a real browser (needs Playwright and the server above)
