/* Tutorial tests: drive the guided battle through real clicks (browser only). */
(function (root) {
  'use strict';
  var H = root.TestHarness, UI = root.Cornered.App, Tu = root.Cornered.Tutorial, E = root.Cornered.Engine;
  var describe = H.describe, it = H.it, expect = H.expect;

  var mounted = [];
  function mount(storage) {
    var host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:1300px;height:860px;';
    document.body.appendChild(host);
    var app = UI.mount(host, { instant: true, sound: false, storage: storage || UI.memoryStorage() });
    mounted.push(app);
    return app;
  }
  function cleanup() {
    while (mounted.length) {
      var app = mounted.pop(), host = app.root;
      app.destroy();
      if (host.parentNode) host.parentNode.removeChild(host);
    }
  }
  function click(el, shift) {
    if (!el) throw new Error('Element to click not found');
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: !!shift }));
  }
  function key(k) { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }
  function q(app, sel) { return app.root.querySelector(sel); }
  function btn(app, act) { return q(app, '[data-act="' + act + '"]'); }
  // The title screen's New game opens setup; then pick the mode there.
  function newGame(app, mode) { click(btn(app, 'new-game')); click(q(app, '[data-key="mode"][data-val="' + mode + '"]')); }
  function coachBtn(app, act) { return q(app, '.coach [data-act="' + act + '"]'); }
  function tile(app, name) { return app.tileEls[Tu.T(name)]; }
  function T(app, name) { return app.state.tiles[Tu.T(name)]; }
  function step(app) { return app.tut ? Tu.STEPS[app.tut.step].id : null; }
  function activeScreen(app) { var s = q(app, '.screen.active'); return s && s.getAttribute('data-screen'); }
  function toasts(app) { return q(app, '.hg-toasts').textContent; }
  function next(app) { click(coachBtn(app, 'tut-next')); }
  function move(app, from, to) { click(tile(app, from)); click(tile(app, to)); }
  // the first of the player's tiles that has somewhere to go
  function movable(app) {
    var s = app.state;
    app.selected = null;
    for (var i = 0; i < s.tiles.length; i++) if (s.tiles[i].owner === 0 && s.tiles[i].troops >= 2 && E.targetsFrom(s, i).length) return i;
    throw new Error('no movable tile');
  }
  function begin(app) { click(btn(app, 'tutorial')); return app; }

  // Plays the guided part of the tutorial exactly as the coach asks.
  function playThrough(app, upTo) {
    var script = [
      ['welcome', function () { next(app); }],
      ['keeps', function () { next(app); }],
      ['place', function () { click(tile(app, 'C2')); click(tile(app, 'C2')); }],
      ['place2', function () { click(tile(app, 'B3')); }],
      ['orders', function () { next(app); }],
      ['claim', function () { move(app, 'C2', 'D2'); }],
      ['forecast', function () { next(app); }],
      ['support', function () { move(app, 'B3', 'C3'); }],
      ['attack', function () { move(app, 'D2', 'D3'); }],
      ['fortify', function () { click(tile(app, 'D3')); click(btn(app, 'fortify')); }],
      ['end', function () { click(btn(app, 'end')); }],
      ['glory', function () { next(app); }],
      ['muster', function () { click(btn(app, 'auto')); }],
      ['undo', function () { var from = movable(app); click(app.tileEls[from]); click(app.tileEls[E.targetsFrom(app.state, from)[0]]); click(btn(app, 'undo')); }],
      ['supply', function () { next(app); }]
    ];
    for (var i = 0; i < script.length; i++) {
      if (step(app) === upTo) return app;
      expect(step(app)).toBe(script[i][0]);
      script[i][1]();
    }
    return app;
  }

  describe('Tutorial: starting', function () {
    it('the title screen offers a Tutorial that starts a guided battle', function () {
      var app = begin(mount());
      expect(activeScreen(app)).toBe('game');
      expect(app.config.tutorial).toBe(true);
      expect(app.state.map.name).toBe('Tutorial');
      expect(app.state.current).toBe(0);
      expect(app.state.reinforcements).toBe(3);
      expect(app.state.ordersLeft).toBe(3);
      expect(T(app, 'D3').owner).toBe(1);
      var coach = q(app, '.coach');
      expect(coach.hidden).toBe(false);
      expect(coach.getAttribute('data-step')).toBe('welcome');
      expect(coach.textContent).toContain('Step 1 of ' + Tu.STEPS.length);
      expect(app.root.classList.contains('tutorial-on')).toBe(true);
      cleanup();
    });

    it('the How to Play overview links to the tutorial', function () {
      var app = mount();
      click(btn(app, 'rules'));
      expect(app.modalKind).toBe('rules');
      click(q(app, '.hg-modal [data-act="tutorial"]'));
      expect(app.modalKind).toBe(null);
      expect(step(app)).toBe('welcome');
      cleanup();
    });

    it('the coach highlights the tiles each step is about', function () {
      var app = begin(mount());
      next(app);
      expect(step(app)).toBe('keeps');
      expect(tile(app, 'B2').classList.contains('tut-focus')).toBe(true);
      expect(tile(app, 'H8').classList.contains('tut-focus')).toBe(true);
      expect(tile(app, 'C2').classList.contains('tut-focus')).toBe(false);
      next(app);
      expect(tile(app, 'C2').classList.contains('tut-focus')).toBe(true);
      expect(tile(app, 'B2').classList.contains('tut-focus')).toBe(false);
      cleanup();
    });
  });

  describe('Tutorial: limiting actions', function () {
    it('info steps block game actions until Next is pressed', function () {
      var app = begin(mount());
      click(tile(app, 'C2'));
      expect(T(app, 'C2').troops).toBe(2);
      expect(toasts(app)).toContain('press Next');
      key('a');
      expect(app.state.reinforcements).toBe(3);
      click(btn(app, 'end'));
      expect(app.state.turn).toBe(1);
      expect(coachBtn(app, 'tut-skip')).toBe(null);
      next(app);
      expect(step(app)).toBe('keeps');
      cleanup();
    });

    it('placing on the wrong tile is refused with the instruction repeated', function () {
      var app = playThrough(begin(mount()), 'place');
      click(tile(app, 'B3'));
      expect(T(app, 'B3').troops).toBe(2);
      expect(toasts(app)).toContain('C2');
      click(btn(app, 'done-muster'));
      expect(app.state.phase).toBe('muster');
      click(tile(app, 'C2'));
      expect(T(app, 'C2').troops).toBe(3);
      expect(step(app)).toBe('place');
      cleanup();
    });

    it('shift-click still places a single troop during guided steps', function () {
      var app = playThrough(begin(mount()), 'place');
      click(tile(app, 'C2'), true);
      expect(T(app, 'C2').troops).toBe(3);
      expect(app.state.reinforcements).toBe(2);
      cleanup();
    });

    it('only the move the coach asks for is allowed, with the right troop count', function () {
      var app = playThrough(begin(mount()), 'claim');
      move(app, 'B3', 'C3');
      expect(T(app, 'C3').owner).toBe(-1);
      expect(toasts(app)).toContain('C2');
      app.selected = null; app.render();
      click(tile(app, 'C2'));
      click(btn(app, 'send-dec'));
      click(tile(app, 'D2'));
      expect(T(app, 'D2').owner).toBe(-1);
      click(btn(app, 'send-inc'));
      click(tile(app, 'D2'));
      expect(T(app, 'D2').owner).toBe(0);
      expect(T(app, 'D2').troops).toBe(3);
      expect(step(app)).toBe('forecast');
      cleanup();
    });

    it('selecting tiles is always allowed, but undo and end turn wait their turn', function () {
      var app = playThrough(begin(mount()), 'support');
      click(tile(app, 'B2'));
      expect(app.selected).toBe(Tu.T('B2'));
      click(tile(app, 'B2'));
      expect(app.selected).toBe(null);
      key('z');
      expect(T(app, 'D2').owner).toBe(0);
      key('e');
      expect(app.state.current).toBe(0);
      cleanup();
    });

    it('the forecast step selects D2 and shows the failing 2 vs 2 attack', function () {
      var app = playThrough(begin(mount()), 'forecast');
      expect(app.selected).toBe(Tu.T('D2'));
      var d3 = tile(app, 'D3');
      expect(d3.className).toContain('tg-lose');
      expect(d3.textContent).toContain('2 vs 2');
      cleanup();
    });
  });

  describe('Tutorial: the scripted battle', function () {
    it('following the coach wins the skirmish and Ember answers with its scripted turn', function () {
      var app = playThrough(begin(mount()), 'end');
      expect(T(app, 'D3').owner).toBe(0);
      expect(T(app, 'D3').fort).toBe(true);
      expect(app.state.glory[0]).toBe(1);
      click(btn(app, 'end'));
      // Ember's scripted reply has been played and it is our turn again
      expect(app.state.turn).toBe(3);
      expect(app.state.current).toBe(0);
      expect(T(app, 'G6').owner).toBe(1);
      expect(T(app, 'G6').troops).toBe(3);
      expect(T(app, 'F8').owner).toBe(1);
      expect(T(app, 'D3').owner).toBe(0);
      expect(step(app)).toBe('glory');
      expect(app.state.glory[0]).toBe(2);
      expect(q(app, '.coach').textContent).toContain('5 reinforcements');
      cleanup();
    });

    it('End Turn skips the confirmation dialog during the lesson', function () {
      var app = playThrough(begin(mount()), 'end');
      app.settings.confirmEnd = true;
      app.state.ordersLeft = 1; // even with orders unused
      click(btn(app, 'end'));
      expect(app.modalKind).toBe(null);
      expect(app.state.turn).toBe(3);
      cleanup();
    });

    it('the undo step waits for a move and then for Undo', function () {
      var app = playThrough(begin(mount()), 'undo');
      expect(app.state.phase).toBe('orders');
      click(btn(app, 'undo'));
      expect(step(app)).toBe('undo');
      expect(toasts(app)).toContain('Make a move');
      var before = JSON.stringify(app.state.tiles), from = movable(app);
      click(app.tileEls[from]);
      click(app.tileEls[E.targetsFrom(app.state, from)[0]]);
      expect(JSON.stringify(app.state.tiles)).not.toBe(before);
      expect(btn(app, 'undo').classList.contains('tut-focus')).toBe(true);
      key('e');
      expect(app.state.turn).toBe(3);
      click(btn(app, 'undo'));
      expect(JSON.stringify(app.state.tiles)).toBe(before);
      expect(step(app)).toBe('supply');
      cleanup();
    });

    it('a walkthrough reaches the finish, and Play on lifts every restriction', function () {
      var app = playThrough(begin(mount()), 'finish');
      expect(step(app)).toBe('finish');
      expect(coachBtn(app, 'tut-playon')).toBeTruthy();
      click(coachBtn(app, 'tut-playon'));
      expect(q(app, '.coach').hidden).toBe(true);
      expect(app.root.classList.contains('tutorial-on')).toBe(false);
      app.settings.confirmEnd = false;
      key('e');
      expect(app.state.turn).toBeGreaterThan(3);
      cleanup();
    });

    it('if the board goes off-script, Ember falls back to the computer player', function () {
      var app = playThrough(begin(mount()), 'end');
      E.apply(app.state, { type: 'end' }); // straight to Ember's turn, without letting it play
      expect(app.state.current).toBe(1);
      expect(app.scriptedPlan()).toBeTruthy();
      T(app, 'H7').troops = 5; // H7 is full: the scripted placement is no longer legal
      expect(app.scriptedPlan()).toBe(null);
      cleanup();
    });
  });

  describe('Tutorial: skip, restart and main menu', function () {
    it('Skip step performs the step for you', function () {
      var app = playThrough(begin(mount()), 'place');
      click(coachBtn(app, 'tut-skip'));
      expect(T(app, 'C2').troops).toBe(4);
      expect(step(app)).toBe('place2');
      click(coachBtn(app, 'tut-skip'));
      expect(app.state.phase).toBe('orders');
      expect(T(app, 'B3').troops).toBe(3);
      cleanup();
    });

    it('skipping every step still plays the whole lesson', function () {
      var app = begin(mount()), guard = 0;
      while (step(app) !== 'finish' && guard++ < 40) {
        var b = coachBtn(app, 'tut-skip') || coachBtn(app, 'tut-next');
        expect(b).toBeTruthy();
        click(b);
      }
      expect(step(app)).toBe('finish');
      expect(T(app, 'D3').owner).toBe(0);
      expect(app.state.turn).toBe(3);
      expect(app.state.phase).toBe('orders');
      cleanup();
    });

    it('Restart begins the tutorial again from a fresh board', function () {
      var app = playThrough(begin(mount()), 'attack');
      click(coachBtn(app, 'tut-restart'));
      expect(step(app)).toBe('welcome');
      expect(T(app, 'D2').owner).toBe(-1);
      expect(T(app, 'C2').troops).toBe(2);
      expect(app.state.reinforcements).toBe(3);
      cleanup();
    });

    it('restarting from the game menu also restarts the tutorial, and Resign is hidden', function () {
      var app = playThrough(begin(mount()), 'claim');
      click(btn(app, 'menu'));
      expect(q(app, '.hg-modal [data-act="resign"]')).toBe(null);
      click(q(app, '.hg-modal [data-act="restart"]'));
      click(q(app, '.hg-modal [data-act="confirm-ok"]') || q(app, '.hg-modal .hg-btn--danger'));
      expect(app.config.tutorial).toBe(true);
      expect(step(app)).toBe('welcome');
      expect(app.state.map.name).toBe('Tutorial');
      cleanup();
    });

    it('Main menu leaves the tutorial and returns to the title screen', function () {
      var app = playThrough(begin(mount()), 'claim');
      click(coachBtn(app, 'tut-menu'));
      expect(activeScreen(app)).toBe('title');
      expect(app.tut).toBe(null);
      expect(q(app, '.coach').hidden).toBe(true);
      cleanup();
    });

    it('a normal battle after the tutorial has no coach and no restrictions', function () {
      var app = playThrough(begin(mount()), 'claim');
      click(coachBtn(app, 'tut-menu'));
      newGame(app, 'local');
      click(btn(app, 'start'));
      expect(app.config.tutorial).toBeFalsy();
      expect(q(app, '.coach').hidden).toBe(true);
      expect(app.tutOn()).toBe(false);
      cleanup();
    });
  });

  describe('Tutorial: saves and records', function () {
    it('the tutorial never replaces a saved battle', function () {
      var storage = UI.memoryStorage(), app = mount(storage);
      newGame(app, 'local');
      click(btn(app, 'start'));
      var saved = storage.getItem(UI.KEYS.save);
      expect(saved).toBeTruthy();
      click(btn(app, 'menu'));
      app.quitToTitle();
      begin(app);
      playThrough(app, 'glory');
      expect(storage.getItem(UI.KEYS.save)).toBe(saved);
      app.quitToTitle();
      expect(app.$.continueBtn.hidden).toBe(false);
      cleanup();
    });

    it('finishing a tutorial battle does not count toward your record', function () {
      var storage = UI.memoryStorage(), app = mount(storage);
      begin(app);
      app.tut.active = false;
      E.resign(app.state, 1);
      app.onGameOver();
      expect(storage.getItem(UI.KEYS.records)).toBe(null);
      cleanup();
    });
  });
})(window);
