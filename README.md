# Cornered

1. Go here: https://bracketdash.github.io/cornered/
2. A game starts at once: you play P1 (blue), who always goes first, against the AI as P2 (orange). Pick who plays each side in the rows beside the board: Manual (a person), or the AI at Low, Mid or High. You can change them at any time, even mid-turn, so two people can share a screen, or you can watch the AI play itself.
3. **Muster:** tap your ringed tiles to place this turn's troops, one per tap (Shift-click fills a tile), or tap Auto-place to let the AI place them as it would at Mid. Done placing moves on to Orders with any left over unused.
4. **Orders:** tap one of your tiles, then a ringed tile next to it: an empty one to claim, one of yours to join up, or a red one to attack. The red badge shows attack against defense, green when you'd win; point at it for the sums, and the tiles that would lend support light up. − and + choose how many troops march. Fortify gives the picked tile 1 more defense.
5. Undo takes back anything this turn. End turn asks for a second tap while you still have orders to give (turn that off in Options).
6. **New game** picks the battlefield (the four maps, or a random one) and the length. **Options** has the speed (Normal, Fast or Instant: how long the AI takes and how fast troops march), the battle odds on the board, a second tap before ending a turn with orders left, patterns for anyone who finds the two colors hard to tell apart, and tile names.
7. Keys: E ends the turn, F fortifies, A auto-places, D is done placing, Z or Ctrl+Z undoes, [ and ] change how many troops march, Esc lets a tile go, and the arrow keys move around the board.

The game is saved as you go, with who plays each side and the options, so a reload carries on where you were.

## How it works

Cornered is one of my own games. This version keeps the rules and computer opponent of the first one and draws them with [Playset](https://bracketdash.github.io/playset/). The title screen, tutorial, sound, battle log, turn banners, toasts, confetti and results charts of the first version are left out (they're still in this repo's history); the results are a table under the scores.

`engine.js` holds the rules, with no page: the maps, Muster, the four orders, battles, supply lines, Glory and the ways to win. `ai.js` is the AI: it plans a whole turn on a copy of the game, scoring each position by Glory, income, supply, threats to its Keep and to yours, and the Crown. At Low it adds a lot of noise to its choices, at Mid a little, and at High none, looking at several orders together.

## Built with

[Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the help window and the light / dark / system switch, and its games parts give the player rows (worded and drawn like [MinnieMax](https://bracketdash.github.io/minnie-max/)'s control bar), the Glory meters, the facts line, the speed choice, the two-tap buttons and the marching troops. Its utils plugin saves the game, gives the board's neighbors and distances and moves around the board with the arrow keys, and its seeded random numbers make random battlefields, so a seed always makes the same map. All of it loads from jsDelivr, so the folder is just the page, `app.js` (the page's code), `engine.js` (the rules), `ai.js` (the computer) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/engine.test.js` checks the rules (maps and random maps, Muster, moves and claims, battles and support, Momentum and Glory, taking a Keep, fortifying, supply, upkeep and attrition, and random games played to the end), and `tests/ai.test.js` checks the AI (legal plans that leave the game alone, spending its troops, taking a Keep it can capture, guarding its own, finishing a game on every map, and High beating Low). Both are written with `describe` and `expect` in `tests/expect.js`, on top of the check kit in `tests/check.js`. `tests/page.test.js` checks that `index.html` asks for the newest copy of each file. Run `npm run stamp` after changing one, so nobody's browser mixes the new page with an old file it had saved.
