/* Interface tests: these drive real App instances through clicks and key presses (browser only). */
(function (root) {
  'use strict';
  var T = root.TestHarness, E = root.Cornered.Engine, UI = root.Cornered.App;
  var describe = T.describe, it = T.it, expect = T.expect;
  var R = E.RULES;

  var mounted = [];
  function mount(opts, storage) {
    var host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:1300px;height:860px;';
    document.body.appendChild(host);
    var app = UI.mount(host, Object.assign({ instant: true, sound: false, storage: storage || UI.memoryStorage() }, opts || {}));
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
  function key(k, extra) { document.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: k, bubbles: true, cancelable: true }, extra || {}))); }
  function q(app, sel) { return app.root.querySelector(sel); }
  function qa(app, sel) { return Array.prototype.slice.call(app.root.querySelectorAll(sel)); }
  function btn(app, act) { return q(app, '[data-act="' + act + '"]'); }
  // The title screen's New game opens setup; then pick the mode there.
  function newGame(app, mode) { click(btn(app, 'new-game')); click(q(app, '[data-key="mode"][data-val="' + mode + '"]')); }
  function at(name) { return (parseInt(name.slice(1), 10) - 1) * 9 + (name.charCodeAt(0) - 65); }
  function tile(app, name) { return app.tileEls[at(name)]; }
  function activeScreen(app) { var s = q(app, '.screen.active'); return s && s.getAttribute('data-screen'); }
  function setT(app, name, owner, troops, fort) {
    var t = app.state.tiles[at(name)];
    t.owner = owner; t.troops = owner < 0 ? 0 : troops; t.fort = !!fort;
  }
  function toOrders(app, n) {
    var s = app.state;
    s.phase = 'orders'; s.reinforcements = 0; s.ordersLeft = n == null ? 3 : n; s.momentumUsed = false;
    app.render();
  }

  // Start a game through the setup screen.
  function startGame(app, opts) {
    opts = opts || {};
    newGame(app, opts.mode === 'ai' ? 'ai' : 'local');
    if (opts.mode === 'cpu') click(q(app, '[data-key="mode"][data-val="cpu"]'));
    if (opts.cpu0) click(q(app, '[data-key="cpu0"][data-val="' + opts.cpu0 + '"]'));
    if (opts.cpu1) click(q(app, '[data-key="cpu1"][data-val="' + opts.cpu1 + '"]'));
    if (opts.level) click(q(app, '[data-key="level"][data-val="' + opts.level + '"]'));
    if (opts.side != null) click(q(app, '[data-key="side"][data-val="' + opts.side + '"]'));
    click(q(app, '[data-key="first"][data-val="' + (opts.first == null ? 0 : opts.first) + '"]'));
    click(q(app, '[data-key="mapId"][data-val="' + (opts.map || 'classic') + '"]'));
    if (opts.length) click(q(app, '[data-key="length"][data-val="' + opts.length + '"]'));
    click(btn(app, 'start'));
    return app;
  }

  describe('UI: title & setup', function () {
    it('starts on the title screen with no Continue button', function () {
      var app = mount();
      expect(activeScreen(app)).toBe('title');
      expect(btn(app, 'continue').hidden).toBe(true);
      expect(q(app, '.hg-records, [data-ref="records"]')).toBe(null);
      expect(qa(app, '.title-board .tile').length).toBe(81);
      cleanup();
    });

    it('opens the setup screen in the chosen mode', function () {
      var app = mount();
      newGame(app, 'ai');
      expect(activeScreen(app)).toBe('setup');
      expect(q(app, '[data-key="level"]')).toBeTruthy();
      click(q(app, '[data-key="mode"][data-val="local"]'));
      expect(q(app, '[data-key="level"]')).toBe(null);
      expect(qa(app, '[data-name]').length).toBe(2);
      cleanup();
    });

    it('shows a preview card for every map and selects one', function () {
      var app = mount();
      newGame(app, 'local');
      expect(qa(app, '.map-card').length).toBe(E.MAPS.length + 1);
      click(q(app, '[data-key="mapId"][data-val="rift"]'));
      expect(app.setup.mapId).toBe('rift');
      expect(q(app, '.map-card.on').getAttribute('data-val')).toBe('rift');
      expect(q(app, '[data-ref="setupSummary"]').textContent).toMatch(/The Rift/);
      cleanup();
    });

    it('random maps expose a seed that can be rerolled', function () {
      var app = mount();
      newGame(app, 'local');
      click(q(app, '[data-key="mapId"][data-val="random"]'));
      expect(q(app, '[data-ref-seed]')).toBeTruthy();
      var seed = app.setup.seed, tries = 0;
      while (app.setup.seed === seed && tries++ < 5) click(btn(app, 'reroll'));
      expect(app.setup.seed).not.toBe(seed);
      cleanup();
    });

    it('back button returns to the title', function () {
      var app = mount();
      newGame(app, 'ai');
      click(q(app, '.screen-setup [data-act="to-title"]'));
      expect(activeScreen(app)).toBe('title');
      cleanup();
    });

    it('remembers setup choices between sessions', function () {
      var storage = UI.memoryStorage();
      var app = mount({}, storage);
      newGame(app, 'ai');
      click(q(app, '[data-key="level"][data-val="hard"]'));
      cleanup();
      var app2 = mount({}, storage);
      expect(app2.setup.level).toBe('hard');
      cleanup();
    });

    it('builds the game config from setup (names, length, AI name)', function () {
      var app = mount();
      newGame(app, 'ai');
      click(q(app, '[data-key="level"][data-val="easy"]'));
      click(q(app, '[data-key="length"][data-val="quick"]'));
      var input = q(app, '[data-name="0"]');
      input.value = 'Hannibal';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      var cfg = app.configFromSetup();
      expect(cfg.names).toEqual(['Hannibal', 'Recruit']);
      expect(cfg.gloryTarget).toBe(15);
      expect(cfg.maxRounds).toBe(20);
      expect(cfg.humanSide).toBe(0);
      cleanup();
    });
  });

  describe('UI: starting a battle', function () {
    it('renders the board, both player cards and the muster prompt', function () {
      var app = startGame(mount());
      expect(activeScreen(app)).toBe('game');
      expect(qa(app, '.board .tile').length).toBe(81);
      expect(tile(app, 'B2').className).toContain('own-0');
      expect(tile(app, 'B2').querySelector('.num').textContent).toBe(String(R.START_TROOPS));
      expect(tile(app, 'H8').className).toContain('own-1');
      expect(q(app, '[data-ref="p0"]').className).toContain('active');
      expect(q(app, '[data-ref="hint"]').textContent).toMatch(/Muster/);
      expect(btn(app, 'auto').hidden).toBe(false);
      expect(btn(app, 'fortify').hidden).toBe(true);
      cleanup();
    });

    it('renders terrain classes from the map', function () {
      var app = startGame(mount(), { map: 'classic' });
      expect(tile(app, 'E5').className).toContain('t-crown');
      expect(tile(app, 'D3').className).toContain('t-village');
      expect(tile(app, 'H3').className).toContain('t-rock');
      cleanup();
    });

    it('a coin toss picks a valid first player', function () {
      var app = mount();
      newGame(app, 'local');
      click(q(app, '[data-key="first"][data-val="random"]'));
      click(btn(app, 'start'));
      expect([0, 1]).toContain(app.state.current);
      cleanup();
    });

    it('labels tiles for screen readers', function () {
      var app = startGame(mount());
      expect(tile(app, 'B2').getAttribute('aria-label')).toMatch(/B2, Keep, Azure 3 troops/);
      expect(tile(app, 'E5').getAttribute('aria-label')).toMatch(/Crown, empty/);
      cleanup();
    });
  });

  describe('UI: muster', function () {
    it('clicking a glowing tile places a reinforcement', function () {
      var app = startGame(mount());
      expect(tile(app, 'B2').className).toContain('placeable');
      click(tile(app, 'B2'));
      expect(app.state.tiles[at('B2')].troops).toBe(R.START_TROOPS + 1);
      expect(tile(app, 'B2').querySelector('.num').textContent).toBe(String(R.START_TROOPS + 1));
      expect(qa(app, '.tile[data-idx="' + at('B2') + '"] .pips i.on').length).toBe(R.START_TROOPS + 1);
      cleanup();
    });

    it('placing the last reinforcement moves to the orders phase', function () {
      var app = startGame(mount());
      click(tile(app, 'B2')); click(tile(app, 'B2'));
      expect(app.state.phase).toBe('orders');
      expect(btn(app, 'fortify').hidden).toBe(false);
      expect(btn(app, 'auto').hidden).toBe(true);
      expect(q(app, '[data-ref="hint"]').textContent).toMatch(/Orders/);
      cleanup();
    });

    it('shift-click fills a tile', function () {
      var app = startGame(mount());
      app.state.reinforcements = 5;
      app.state.tiles[at('B2')].troops = 1;
      app.render();
      click(tile(app, 'B2'), true);
      expect(app.state.tiles[at('B2')].troops).toBe(R.CAP);
      cleanup();
    });

    it('clicking an invalid tile shows an error toast', function () {
      var app = startGame(mount());
      click(tile(app, 'E5'));
      expect(q(app, '.hg-toast--bad')).toBeTruthy();
      expect(app.state.reinforcements).toBe(R.BASE_INCOME);
      cleanup();
    });

    it('auto-place spends every reinforcement', function () {
      var app = startGame(mount());
      click(btn(app, 'auto'));
      expect(app.state.phase).toBe('orders');
      expect(E.countTroops(app.state, 0)).toBe(R.START_TROOPS + R.BASE_INCOME);
      cleanup();
    });

    it('"Done placing" forfeits the rest', function () {
      var app = startGame(mount());
      click(btn(app, 'done-muster'));
      expect(app.state.phase).toBe('orders');
      expect(E.countTroops(app.state, 0)).toBe(R.START_TROOPS);
      cleanup();
    });
  });

  describe('UI: orders', function () {
    function ready(mode) {
      var app = startGame(mount(), { mode: mode });
      click(tile(app, 'B2')); click(tile(app, 'B2')); // keep now has 5
      return app;
    }

    it('selecting a tile highlights legal destinations', function () {
      var app = ready();
      click(tile(app, 'B2'));
      expect(app.selected).toBe(at('B2'));
      expect(tile(app, 'B2').className).toContain('selected');
      expect(qa(app, '.board .tile.tg-claim').length).toBe(4);
      expect(btn(app, 'send-inc').closest('[data-ref="sendCtl"]').hidden).toBe(false);
      expect(q(app, '[data-ref="sendVal"]').textContent).toBe('4');
      cleanup();
    });

    it('clicking a destination claims it and the army stays selected', function () {
      var app = ready();
      click(tile(app, 'B2'));
      click(tile(app, 'C2'));
      expect(app.state.tiles[at('C2')].owner).toBe(0);
      expect(app.state.tiles[at('C2')].troops).toBe(4);
      expect(tile(app, 'C2').className).toContain('own-0');
      expect(app.state.ordersLeft).toBe(R.FIRST_TURN_ORDERS - 1);
      expect(app.selected).toBe(at('C2'));
      cleanup();
    });

    it('the send control changes how many troops march', function () {
      var app = ready();
      click(tile(app, 'B2'));
      click(btn(app, 'send-dec'));
      click(btn(app, 'send-dec'));
      expect(q(app, '[data-ref="sendVal"]').textContent).toBe('2');
      click(tile(app, 'B3'));
      expect(app.state.tiles[at('B3')].troops).toBe(2);
      expect(app.state.tiles[at('B2')].troops).toBe(3);
      cleanup();
    });

    it('keyboard [ and ] adjust the troops to send', function () {
      var app = ready();
      click(tile(app, 'B2'));
      key('[');
      expect(app.sendCount()).toBe(3);
      key(']'); key(']');
      expect(app.sendCount()).toBe(4);
      cleanup();
    });

    it('clicking the selected tile again, Escape or right-click deselects', function () {
      var app = ready();
      click(tile(app, 'B2'));
      click(tile(app, 'B2'));
      expect(app.selected).toBe(null);
      click(tile(app, 'B2'));
      key('Escape');
      expect(app.selected).toBe(null);
      click(tile(app, 'B2'));
      app.$.board.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      expect(app.selected).toBe(null);
      cleanup();
    });

    it('attack targets show a forecast badge and the inspector explains the battle', function () {
      var app = ready();
      toOrders(app);
      setT(app, 'D4', 0, 5); setT(app, 'E4', 1, 2); setT(app, 'D5', 1, 5); setT(app, 'E5', 0, 1);
      app.render();
      click(tile(app, 'D4'));
      var win = tile(app, 'E4'), lose = tile(app, 'D5');
      expect(win.className).toContain('tg-attack');
      expect(win.className).toContain('tg-win');
      expect(win.querySelector('.fc').textContent).toBe('4 vs 2');
      expect(lose.className).toContain('tg-lose');
      win.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      expect(q(app, '[data-ref="inspector"]').textContent).toMatch(/Attack E4/);
      expect(q(app, '[data-ref="inspector"]').textContent).toMatch(/Captured/);
      cleanup();
    });

    it('hovering an attack target highlights supporting tiles', function () {
      var app = ready();
      toOrders(app);
      setT(app, 'D4', 0, 5); setT(app, 'E4', 1, 5); setT(app, 'E3', 0, 4);
      app.render();
      click(tile(app, 'D4'));
      tile(app, 'E4').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      expect(tile(app, 'E3').className).toContain('supporting');
      expect(q(app, '[data-ref="inspector"]').textContent).toMatch(/2 support/);
      cleanup();
    });

    it('winning an attack captures the tile, grants Glory and Momentum', function () {
      var app = ready();
      toOrders(app, 1);
      setT(app, 'D4', 0, 5); setT(app, 'E4', 1, 2);
      app.render();
      click(tile(app, 'D4')); click(tile(app, 'E4'));
      expect(app.state.tiles[at('E4')].owner).toBe(0);
      expect(app.state.glory[0]).toBe(R.CAPTURE_GLORY);
      expect(app.state.ordersLeft).toBe(1);
      expect(q(app, '[data-ref="turnCard"]').textContent).toMatch(/Momentum spent/);
      cleanup();
    });

    it('fortify marks the selected tile', function () {
      var app = ready();
      click(tile(app, 'B2'));
      click(btn(app, 'fortify'));
      expect(app.state.tiles[at('B2')].fort).toBe(true);
      expect(tile(app, 'B2').className).toContain('fort');
      expect(btn(app, 'fortify').disabled).toBe(true);
      cleanup();
    });

    it('the F key fortifies the selected tile', function () {
      var app = ready();
      click(tile(app, 'B2'));
      key('f');
      expect(app.state.tiles[at('B2')].fort).toBe(true);
      cleanup();
    });

    it('undo reverts actions one at a time', function () {
      var app = ready();
      click(tile(app, 'B2')); click(tile(app, 'C2'));
      expect(btn(app, 'undo').disabled).toBe(false);
      click(btn(app, 'undo'));
      expect(app.state.tiles[at('C2')].owner).toBe(-1);
      expect(app.state.tiles[at('B2')].troops).toBe(5);
      key('z');
      expect(app.state.phase).toBe('muster');
      expect(app.state.reinforcements).toBe(1);
      cleanup();
    });

    it('the End Turn button pulses when no orders are left', function () {
      var app = ready();
      click(tile(app, 'B2')); click(tile(app, 'C2')); click(tile(app, 'D2'));
      expect(app.state.ordersLeft).toBe(0);
      expect(btn(app, 'end').className).toContain('pulse');
      cleanup();
    });

    it('cut-off tiles are marked', function () {
      var app = ready();
      setT(app, 'F6', 0, 2);
      app.render();
      expect(tile(app, 'F6').className).toContain('cut');
      expect(q(app, '[data-ref="p0"]').textContent).toMatch(/cut off/);
      cleanup();
    });

    it('arrow keys move focus around the board', function () {
      var app = ready();
      tile(app, 'B2').focus();
      tile(app, 'B2').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      expect(document.activeElement).toBe(tile(app, 'C2'));
      expect(app.hover).toBe(at('C2'));
      cleanup();
    });
  });

  describe('UI: turns', function () {
    it('ending a turn with unused orders asks for confirmation', function () {
      var app = startGame(mount());
      click(btn(app, 'end'));
      expect(app.modalKind).toBe('confirm');
      expect(app.state.current).toBe(0);
      click(btn(app, 'confirm-ok'));
      expect(app.modalKind).toBe(null);
      expect(app.state.current).toBe(1);
      cleanup();
    });

    it('canceling the confirmation keeps the turn', function () {
      var app = startGame(mount());
      click(btn(app, 'end'));
      click(q(app, '.hg-modal [data-act="close-modal"]'));
      expect(app.state.current).toBe(0);
      cleanup();
    });

    it('turning off confirmations ends the turn directly (E key)', function () {
      var app = startGame(mount());
      app.settings.confirmEnd = false;
      key('e');
      expect(app.state.current).toBe(1);
      expect(q(app, '[data-ref="p1"]').className).toContain('active');
      cleanup();
    });

    it('hot-seat: the second commander can play their turn', function () {
      var app = startGame(mount());
      app.settings.confirmEnd = false;
      key('e');
      expect(app.isHumanTurn()).toBe(true);
      click(tile(app, 'H8'));
      expect(app.state.tiles[at('H8')].troops).toBe(R.START_TROOPS + 1);
      cleanup();
    });

    it('vs computer: the AI plays its turn and hands control back', function () {
      var app = startGame(mount(), { mode: 'ai', level: 'normal', side: 0, first: 0 });
      app.settings.confirmEnd = false;
      click(btn(app, 'auto'));
      key('e');
      expect(app.state.current).toBe(0);
      expect(app.state.turn).toBe(3);
      expect(E.countTiles(app.state, 1)).toBeGreaterThan(1);
      expect(app.canAct()).toBe(true);
      cleanup();
    });

    it('vs computer: the AI moves first when it wins the toss', function () {
      var app = startGame(mount(), { mode: 'ai', side: 0, first: 1 });
      expect(app.state.current).toBe(0);
      expect(app.state.turn).toBe(2);
      cleanup();
    });

    it('vs computer: playing as Ember works', function () {
      var app = startGame(mount(), { mode: 'ai', side: 1, first: 0 });
      expect(app.config.humanSide).toBe(1);
      expect(app.state.current).toBe(1);
      expect(app.canAct()).toBe(true);
      cleanup();
    });

    it('input is ignored while the opponent is busy', function () {
      var app = startGame(mount());
      app.busy = true;
      click(tile(app, 'B2'));
      expect(app.state.tiles[at('B2')].troops).toBe(R.START_TROOPS);
      cleanup();
    });

    it('the log records what happened', function () {
      var app = startGame(mount());
      toOrders(app);
      setT(app, 'D4', 0, 5); setT(app, 'E4', 1, 2);
      app.render();
      click(tile(app, 'D4')); click(tile(app, 'E4'));
      expect(q(app, '[data-ref="log"]').textContent).toMatch(/Captured E4/);
      cleanup();
    });

    it('the glory bar reflects Glory earned', function () {
      var app = startGame(mount());
      app.state.glory[0] = 10;
      app.render();
      expect(q(app, '[data-ref="p0"] .glory-bar .fill').style.width).toBe('50%');
      cleanup();
    });
  });

  describe('UI: saving', function () {
    it('saves after every action and offers Continue', function () {
      var storage = UI.memoryStorage();
      var app = startGame(mount({}, storage));
      click(tile(app, 'B2'));
      var saved = JSON.parse(storage.getItem(UI.KEYS.save));
      expect(saved.state.tiles[at('B2')].troops).toBe(R.START_TROOPS + 1);
      cleanup();
      var app2 = mount({}, storage);
      expect(btn(app2, 'continue').hidden).toBe(false);
      click(btn(app2, 'continue'));
      expect(activeScreen(app2)).toBe('game');
      expect(app2.state.tiles[at('B2')].troops).toBe(R.START_TROOPS + 1);
      expect(app2.state.reinforcements).toBe(1);
      cleanup();
    });

    it('quitting to the menu keeps the battle available', function () {
      var storage = UI.memoryStorage();
      var app = startGame(mount({}, storage));
      click(btn(app, 'menu'));
      expect(app.modalKind).toBe('menu');
      click(q(app, '.hg-modal [data-act="to-title"]'));
      expect(activeScreen(app)).toBe('title');
      expect(btn(app, 'continue').hidden).toBe(false);
      cleanup();
    });

    it('survives storage that throws', function () {
      var broken = { getItem: function () { throw new Error('no'); }, setItem: function () { throw new Error('no'); }, removeItem: function () {} };
      var app = startGame(mount({}, broken));
      click(tile(app, 'B2'));
      expect(app.state.tiles[at('B2')].troops).toBe(R.START_TROOPS + 1);
      cleanup();
    });
  });

  describe('UI: game over', function () {
    function nearWin(app) {
      toOrders(app);
      setT(app, 'H7', 0, 5);
      app.state.tiles[at('H8')].troops = 1;
      app.render();
    }

    it('capturing the enemy Keep shows the victory screen', function () {
      var storage = UI.memoryStorage();
      var app = startGame(mount({}, storage), { mode: 'ai', level: 'easy', side: 0, first: 0 });
      nearWin(app);
      click(tile(app, 'H7')); click(tile(app, 'H8'));
      expect(app.state.winner).toBe(0);
      expect(app.modalKind).toBe('gameover');
      expect(q(app, '.go-hero').textContent).toMatch(/Victory!/);
      expect(q(app, '.go-hero').textContent).toMatch(/stormed the enemy Keep/);
      expect(q(app, '.go-stats')).toBeTruthy();
      expect(q(app, '.hg-modal svg.chart')).toBeTruthy();
      expect(storage.getItem(UI.KEYS.save)).toBe(null);
      cleanup();
    });

    it('chart tabs switch the statistic', function () {
      var app = startGame(mount());
      nearWin(app);
      click(tile(app, 'H7')); click(tile(app, 'H8'));
      click(q(app, '[data-act="chart"][data-val="glory"]'));
      expect(q(app, '[data-act="chart"][data-val="glory"]').className).toContain('on');
      expect(q(app, '.hg-modal svg.chart').getAttribute('aria-label')).toMatch(/glory/);
      cleanup();
    });

    it('local games announce the winner by name', function () {
      var app = startGame(mount());
      nearWin(app);
      click(tile(app, 'H7')); click(tile(app, 'H8'));
      expect(q(app, '.go-hero').textContent).toMatch(/Azure wins!/);
      cleanup();
    });

    it('View Board closes the results and the Results button reopens them', function () {
      var app = startGame(mount());
      nearWin(app);
      click(tile(app, 'H7')); click(tile(app, 'H8'));
      click(q(app, '.hg-modal [data-act="close-modal"]'));
      expect(app.modalKind).toBe(null);
      expect(btn(app, 'end').textContent).toMatch(/Results/);
      click(btn(app, 'end'));
      expect(app.modalKind).toBe('gameover');
      cleanup();
    });

    it('rematch starts a fresh battle with the same settings', function () {
      var app = startGame(mount(), { map: 'rift' });
      nearWin(app);
      click(tile(app, 'H7')); click(tile(app, 'H8'));
      click(btn(app, 'rematch'));
      expect(app.state.phase).toBe('muster');
      expect(app.state.turn).toBe(1);
      expect(app.state.map.id).toBe('rift');
      expect(app.modalKind).toBe(null);
      cleanup();
    });

    it('resigning from the menu concedes the battle', function () {
      var storage = UI.memoryStorage();
      var app = startGame(mount({}, storage), { mode: 'ai', level: 'hard', side: 0, first: 0 });
      click(btn(app, 'menu'));
      click(q(app, '.hg-modal [data-act="resign"]'));
      expect(app.modalKind).toBe('confirm');
      click(btn(app, 'confirm-ok'));
      expect(app.state.winner).toBe(1);
      expect(q(app, '.go-hero').textContent).toMatch(/Defeat/);
      cleanup();
    });

    it('restarting from the menu begins a new battle', function () {
      var app = startGame(mount());
      click(tile(app, 'B2'));
      click(btn(app, 'menu'));
      click(q(app, '.hg-modal [data-act="restart"]'));
      click(btn(app, 'confirm-ok'));
      expect(app.state.turn).toBe(1);
      expect(app.state.tiles[at('B2')].troops).toBe(R.START_TROOPS);
      cleanup();
    });

    it('keeps no battle record', function () {
      var storage = UI.memoryStorage();
      var app = startGame(mount({}, storage), { mode: 'ai', level: 'normal', side: 0, first: 0 });
      nearWin(app);
      click(tile(app, 'H7')); click(tile(app, 'H8'));
      click(q(app, '.hg-modal [data-act="to-title"]'));
      expect(q(app, '.hg-records')).toBe(null);
      expect(storage.getItem('cornered.records.v1')).toBe(null);
      cleanup();
    });
  });

  describe('UI: modals & settings', function () {
    it('How to Play has navigable pages', function () {
      var app = mount();
      click(q(app, '.screen-title [data-act="rules"]'));
      expect(app.modalKind).toBe('rules');
      var pages = qa(app, '.hg-rules-nav button').length;
      expect(pages).toBeGreaterThan(5);
      for (var i = 0; i < pages - 1; i++) click(q(app, '.hg-modal-foot [data-act="rules-page"].hg-btn--primary'));
      expect(app.rulesPage).toBe(pages - 1);
      expect(q(app, '.hg-modal-foot .hg-btn--primary').textContent).toMatch(/Got it/);
      click(q(app, '.hg-rules-nav button'));
      expect(app.rulesPage).toBe(0);
      key('ArrowRight');
      expect(app.rulesPage).toBe(1);
      key('Escape');
      expect(app.modalKind).toBe(null);
      cleanup();
    });

    it('every rules page contains example boards or text', function () {
      var app = mount();
      for (var i = 0; i < 8; i++) {
        app.openRules(i);
        expect(q(app, '.hg-rules-page h3').textContent.length).toBeGreaterThan(3);
      }
      cleanup();
    });

    it('H opens the rules, M toggles sound', function () {
      var app = startGame(mount());
      key('h');
      expect(app.modalKind).toBe('rules');
      key('Escape');
      var before = app.settings.sound;
      key('m');
      expect(app.settings.sound).toBe(!before);
      cleanup();
    });

    it('settings toggles apply immediately and persist', function () {
      var storage = UI.memoryStorage();
      var app = startGame(mount({}, storage));
      click(btn(app, 'settings'));
      expect(app.modalKind).toBe('settings');
      var cb = q(app, '.hg-modal input[name="forecast"]');
      cb.checked = false;
      cb.dispatchEvent(new Event('change', { bubbles: true }));
      expect(app.root.classList.contains('no-forecast')).toBe(true);
      var pat = q(app, '.hg-modal input[name="patterns"]');
      pat.checked = true;
      pat.dispatchEvent(new Event('change', { bubbles: true }));
      expect(app.root.classList.contains('patterns')).toBe(true);
      expect(q(app, '.hg-modal [data-act="set-anim"]')).toBe(null);
      expect(/speed|record/i.test(q(app, '.hg-modal').textContent)).toBe(false);
      var saved = JSON.parse(storage.getItem(UI.KEYS.settings));
      expect(saved.forecast).toBe(false);
      expect(saved.patterns).toBe(true);
      cleanup();
    });

    it('the top bar Speed button steps through Normal, Fast and Instant, and persists', function () {
      var storage = UI.memoryStorage();
      var app = startGame(mount({}, storage));
      var sp = btn(app, 'speed');
      expect(app.settings.speed).toBe(0);
      expect(sp.getAttribute('aria-label')).toBe('Speed: Normal');
      expect(q(app, '[data-act="speed"] use').getAttribute('href')).toBe('#hg-i-speed-normal');
      click(sp);
      expect(app.settings.speed).toBe(1);
      expect(sp.getAttribute('aria-label')).toBe('Speed: Fast');
      expect(JSON.parse(storage.getItem(UI.KEYS.settings)).speed).toBe(1);
      click(sp);
      expect(sp.getAttribute('aria-label')).toBe('Speed: Instant');
      expect(app.root.classList.contains('no-anim')).toBe(true);
      click(sp);
      expect(app.settings.speed).toBe(0);
      cleanup();
    });

    it('an old Animation speed setting carries over to Speed', function () {
      var storage = UI.memoryStorage();
      storage.setItem(UI.KEYS.settings, JSON.stringify({ anim: 'off' }));
      var app = mount({}, storage);
      expect(app.settings.speed).toBe(2);
      expect(app.settings.anim).toBe(undefined);
      cleanup();
    });

    it('Escape opens the pause menu and closes it again', function () {
      var app = startGame(mount());
      key('Escape');
      expect(app.modalKind).toBe('menu');
      key('Escape');
      expect(app.modalKind).toBe(null);
      cleanup();
    });

    it('a modal blocks board input', function () {
      var app = startGame(mount());
      click(btn(app, 'menu'));
      app.tileClick(at('B2'));
      expect(app.state.tiles[at('B2')].troops).toBe(R.START_TROOPS);
      cleanup();
    });
  });

  function waitFor(cond, ms) {
    var t0 = Date.now();
    return new Promise(function (resolve, reject) {
      (function poll() {
        if (cond()) resolve();
        else if (Date.now() - t0 > (ms || 20000)) reject(new Error('Timed out waiting'));
        else setTimeout(poll, 10);
      })();
    });
  }

  describe('UI: AI vs AI', function () {
    it('setup offers a computer for each side', function () {
      var app = mount();
      newGame(app, 'local');
      click(q(app, '[data-key="mode"][data-val="cpu"]'));
      expect(q(app, '[data-key="cpu0"]')).toBeTruthy();
      expect(q(app, '[data-key="cpu1"]')).toBeTruthy();
      expect(q(app, '[data-name]')).toBe(null);
      click(q(app, '[data-key="cpu0"][data-val="easy"]'));
      click(q(app, '[data-key="cpu1"][data-val="hard"]'));
      expect(q(app, '[data-ref="setupSummary"]').textContent).toMatch(/Recruit vs Warlord/);
      var cfg = app.configFromSetup();
      expect(cfg.mode).toBe('cpu');
      expect(cfg.levels).toEqual(['easy', 'hard']);
      expect(cfg.names).toEqual(['Azure Recruit', 'Ember Warlord']);
      expect(cfg.humanSide).toBe(null);
      cleanup();
    });

    it('both sides are computers and nobody can interfere', function () {
      var app = startGame(mount(), { mode: 'cpu', cpu0: 'normal', cpu1: 'easy', length: 'quick' });
      expect(app.isHuman(0)).toBe(false);
      expect(app.isHuman(1)).toBe(false);
      expect(app.levelFor(0)).toBe('normal');
      expect(app.levelFor(1)).toBe('easy');
      expect(app.canAct()).toBe(false);
      expect(q(app, '[data-ref="p0"] .hg-player-sub').textContent).toMatch(/Computer \(Captain\)/);
      cleanup();
    });

    it('a spectated battle plays itself to the end', function () {
      var storage = UI.memoryStorage();
      var app = startGame(mount({}, storage), { mode: 'cpu', cpu0: 'hard', cpu1: 'easy', length: 'quick' });
      return waitFor(function () { return app.state.phase === 'over' && app.modalKind === 'gameover'; }).then(function () {
        expect(q(app, '.go-hero').textContent).toMatch(/wins!|Stalemate/);
        expect(app.state.turn).toBeGreaterThan(4);
        cleanup();
      }, function (e) { cleanup(); throw e; });
    });

    it('the pause menu has no Resign button while spectating', function () {
      var app = startGame(mount(), { mode: 'cpu' });
      app.cancelTimers(); app.session++;
      app.openMenu();
      expect(q(app, '.hg-modal [data-act="resign"]')).toBe(null);
      expect(q(app, '.hg-modal [data-act="restart"]')).toBeTruthy();
      cleanup();
    });
  });

  describe('UI: mini boards', function () {
    it('parses tokens for owners, troops, terrain and flags', function () {
      var host = document.createElement('div');
      host.innerHTML = UI.miniBoard(['a3K b2h* .', '# v a1!']);
      var tiles = host.querySelectorAll('.tile');
      expect(tiles.length).toBe(6);
      expect(tiles[0].className).toContain('own-0');
      expect(tiles[0].className).toContain('t-keep');
      expect(tiles[0].querySelector('.num').textContent).toBe('3');
      expect(tiles[1].className).toContain('fort');
      expect(tiles[1].className).toContain('t-hill');
      expect(tiles[3].className).toContain('t-rock');
      expect(tiles[5].className).toContain('cut');
      expect(host.querySelector('.mini').getAttribute('style')).toContain('--cols:3');
    });
  });

  describe('UI: full game smoke test', function () {
    it('a whole game against the computer can be played to the end through the UI', function () {
      var app = startGame(mount(), { mode: 'ai', level: 'easy', side: 0, first: 0, length: 'quick' });
      app.settings.confirmEnd = false;
      var guard = 0;
      while (app.state.phase !== 'over' && guard++ < 200) {
        if (app.state.phase === 'muster') click(btn(app, 'auto'));
        // human plays like the advisor would: let the AI plan our orders
        var plan = root.Cornered.AI.planTurn(app.state, 'normal', guard);
        plan.forEach(function (a) {
          if (app.state.phase === 'over' || a.type === 'end') return;
          if (a.type === 'move') { app.selected = null; click(tile(app, E.tileName(app.state, a.from))); app.send = a.n; click(tile(app, E.tileName(app.state, a.to))); }
          else if (a.type === 'fortify') { app.selected = a.idx; click(btn(app, 'fortify')); }
        });
        if (app.state.phase !== 'over') key('e');
      }
      expect(app.state.phase).toBe('over');
      expect(app.modalKind).toBe('gameover');
      cleanup();
    });
  });
  describe('UI: the Hatch Games design system', function () {
    it('loads the shared files and gives buttons their icons', function () {
      var app = mount();
      expect(root.HG && root.HG.version).toBe('1.1.0');
      expect(document.getElementById('hg-sprite')).toBeTruthy();
      expect(q(app, '[data-act="new-game"] use').getAttribute('href')).toBe('#hg-i-plus');
      cleanup();
    });

    it('the title menu is in the shared order: Continue, New game, Tutorial, How to play, Settings', function () {
      var app = mount();
      expect(qa(app, '.hg-menu > button').map(function (b) { return b.getAttribute('data-act'); }))
        .toEqual(['continue', 'new-game', 'tutorial', 'rules', 'settings']);
      expect(btn(app, 'new-game').className).toContain('hg-btn--primary');
      cleanup();
    });

    it('the top bar has Menu and the name at left, then Undo, a line, and Speed, Sound, Log, How to play and Settings at right', function () {
      var app = startGame(mount(), {});
      expect(qa(app, '.hg-topbar-start > *').map(function (el) { return el.getAttribute('data-act') || el.className; }))
        .toEqual(['menu', 'hg-brand brand']);
      expect(qa(app, '.hg-topbar-end > *').map(function (el) { return el.getAttribute('data-act') || el.className; }))
        .toEqual(['undo', 'hg-topbar-sep', 'speed', 'toggle-sound', 'log', 'rules', 'settings']);
      expect(q(app, '.hg-actionbar [data-act="undo"]')).toBe(null);
      expect(q(app, '[data-ref="meta"]').textContent).toMatch(/Round 1/);
      cleanup();
    });

    it('the Menu is in the shared order, and Settings goes back to it', function () {
      var app = startGame(mount(), {});
      key('Escape');
      expect(app.modalKind).toBe('menu');
      expect(qa(app, '.hg-menu-list > button').map(function (b) { return b.getAttribute('data-act'); }))
        .toEqual(['close-modal', 'rules', 'log', 'settings', 'restart', 'resign', 'to-title']);
      click(q(app, '.hg-modal [data-act="settings"]'));
      expect(app.modalKind).toBe('settings');
      click(q(app, '.hg-modal-foot [data-act="menu"]'));
      expect(app.modalKind).toBe('menu');
      cleanup();
    });

    it('below 1100px the Log button and L open the log drawer', function () {
      var app = startGame(mount(), {});
      app.isWide = function () { return false; };
      click(btn(app, 'log'));
      expect(q(app, '[data-ref="logDrawer"]').className).toContain('is-open');
      expect(q(app, '[data-ref="logDrawerList"]').textContent.length).toBeGreaterThan(0);
      key('l');
      expect(q(app, '[data-ref="logDrawer"]').className).not.toContain('is-open');
      cleanup();
    });

    it('from 1100px, where the log has its own column, L flashes that column and opens no drawer', function () {
      var app = startGame(mount(), {});
      app.isWide = function () { return true; };
      key('l');
      expect(q(app, '[data-ref="logDrawer"]').className).not.toContain('is-open');
      expect(q(app, '[data-ref="log"]').parentNode.className).toContain('cn-flash');
      cleanup();
    });

    it('a resignation names the winner in the log', function () {
      var app = startGame(mount(), {});
      app.state.log.push({ turn: 3, round: 2, player: 1, text: 'Victory: the other side resigned!' });
      expect(app.logText(app.state.log[app.state.log.length - 1])).toMatch(/^<b>.+ wins:<\/b> the other side resigned!$/);
      cleanup();
    });

    it('Continue says which battle it picks up', function () {
      var storage = UI.memoryStorage();
      startGame(mount({}, storage), {});
      cleanup();
      var app = mount({}, storage);
      expect(btn(app, 'continue').hidden).toBe(false);
      expect(q(app, '[data-ref="continueSub"]').textContent).toMatch(/Round 1 · Azure vs Ember/);
      expect(btn(app, 'new-game').className).not.toContain('hg-btn--primary');
      cleanup();
    });
  });
})(window);
