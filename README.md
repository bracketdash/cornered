# Cornered!

A two-player strategy game of supply lines, sieges and glory on a 9×9 grid. Play against the computer (three difficulty levels), against a friend on the same screen, or sit back and watch two computer players battle it out.

**To play, open `index.html` in any modern browser.** You don't need a server, an install or an internet connection. Everything is plain HTML, CSS and JavaScript with no dependencies.

## The rules in one minute

Two armies, **Azure** and **Ember**, start in their **Keeps** near opposite corners.

**Win** by capturing the enemy Keep, or by being first to **20 Glory** (15 in Quick games, 30 in Epic games). If the round limit is reached, the side with the most Glory wins.

**Each turn:**

1. **Upkeep (automatic).** Your fortifications expire. Tiles *cut off* from your Keep lose a troop. You score Glory: **+1 per supplied Village** and **+2 for the supplied Crown**.
2. **Muster.** Place your reinforcements on supplied tiles (max **5** troops per tile). You get
   `2 + 1 per 3 supplied tiles + 1 per Village + 1 for the Crown` reinforcements.
3. **Orders.** Up to **3** orders, each one of:
   - **Move / Claim:** send troops from a tile to an adjacent tile, leaving at least 1 behind.
   - **Attack:** move into an enemy tile.
   - **Fortify:** +1 defense on one of your tiles until your next turn.

**Combat has no dice:**

```
Attack  = troops sent + support (half the troops of each OTHER friendly tile touching the target)
Defense = troops + terrain (Hill +1, Keep +2) + fortified (+1)
```

If Attack is greater than Defense, the attacker wins; ties go to the defender. The loser is wiped out. The winner loses half as many troops as the loser had (rounded down) and always keeps at least 1. Each capture of an enemy tile earns **+1 Glory**. **Momentum:** your first capture each turn refunds the order.

**Supply:** a tile is supplied if a chain of your tiles connects it to your Keep. Only supplied tiles get reinforcements and earn income or Glory. Cut-off tiles lose 1 troop per turn, and a cut-off tile with 1 troop is abandoned.

To balance the opening, the first player has only 2 orders on turn 1, and the second player gets +1 reinforcement on their first turn.

The in-game **How to play** window covers all of this with examples. New players can start with the **Tutorial**: a short guided battle where a coach explains each idea and walks you through your first turns. You can skip any step, restart, or return to the main menu at any time.

## Features

- Guided Tutorial battle against the computer
- Vs Computer (Recruit, Captain and Warlord difficulty), local two-player hot-seat, or AI vs AI to spectate (opening the menu pauses play)
- Four hand-made maps plus seeded, symmetric random maps
- Exact battle forecasts on hover, with support highlighting
- Undo within a turn, and auto-save with Continue on the title screen
- Animated battles, synthesized sound effects (Web Audio), confetti
- End-of-game statistics with territory, troop and Glory charts
- Keyboard controls, screen-reader labels, color-blind patterns, reduced-motion support
- Built on the shared [Hatch Games design system](https://github.com/bracketdash/hatch-games-design): the same title screen, setup, top bar, menu, settings and windows as Michael's other games
- Desktop first, and works on a phone

## Project layout

```
index.html          the game (open this)
hg/                 the Hatch Games design system (copied in; don't edit here)
css/style.css       the battlefield's own styling, on top of hg/hatch-games.css
js/engine.js        rules engine: pure logic, no DOM
js/ai.js            computer opponent (heuristic evaluation + beam search)
js/audio.js         synthesized sound effects
js/ui.js            the interface
js/tutorial.js      the guided tutorial (coach panel, scripted battle)
tests/index.html    full test suite in the browser (engine, AI and interface)
tests/run-node.js   optional: engine + AI tests from the command line
```

## Tests

Open `tests/index.html` in a browser to run all **189** tests: the rules engine, the AI, the interface and the tutorial. The interface tests mount the real app and drive it with clicks and key presses.

If you have Node installed, you can also run the engine and AI tests from a terminal:

```
node tests/run-node.js
```
