/* Cornered! — guided tutorial.
 * A scripted first battle: a coach panel explains each idea, tells the player what to do,
 * and refuses any action other than the one asked for. Steps can be skipped (the coach then
 * performs the step itself), the tutorial can be restarted, or abandoned for the main menu.
 * Loaded after ui.js; it extends App.prototype and never touches the player's saved game.
 */
(function (root) {
  'use strict';
  var C = root.Cornered, E = C.Engine, Sound = C.Sound, P = C.App.App.prototype;

  // ------------------------------------------------------------------ battlefield
  var ROWS = [
    '.........',
    '.A.v.....',
    '.........',
    '....h....',
    '....C....',
    '.....v...',
    '......h..',
    '.......B.',
    '.........'
  ];
  var SIZE = ROWS.length, COLS = 'ABCDEFGHI';
  function T(name) { return (parseInt(name.slice(1), 10) - 1) * SIZE + COLS.indexOf(name[0]); }

  function config() {
    return {
      mode: 'ai', level: 'easy', levels: null, humanSide: 0, names: ['You', 'Recruit'],
      tutorial: true, mapId: 'tutorial', seed: 1, first: 0, gloryTarget: 20, maxRounds: 30, length: 'standard'
    };
  }

  function buildState() {
    var s = E.createGame({ rows: ROWS, mapName: 'Tutorial', firstPlayer: 0, gloryTarget: 20, maxRounds: 30 });
    function put(name, owner, troops) { var t = s.tiles[T(name)]; t.owner = owner; t.troops = troops; }
    put('B2', 0, 3); put('C2', 0, 2); put('B3', 0, 2);
    put('H8', 1, 3); put('H7', 1, 2); put('G8', 1, 1);
    put('D3', 1, 2); // an Ember raiding party, right on your doorstep
    s.map.id = 'tutorial';
    s.map.name = 'Tutorial';
    s.income = E.computeIncome(s, 0);
    s.reinforcements = s.income.total;
    s.ordersLeft = 3;
    s.phase = 'muster';
    s.log = [];
    s.stats.history = [];
    return s;
  }

  // Ember's scripted reply on turn 2: build up and march toward the middle, away from your new lands.
  var SCRIPT = [
    { type: 'place', idx: T('H7'), count: 3 },
    { type: 'place', idx: T('G8'), count: 1 },
    { type: 'move', from: T('H7'), to: T('G7'), n: 4 },
    { type: 'move', from: T('G7'), to: T('G6'), n: 3 },
    { type: 'move', from: T('G8'), to: T('F8'), n: 1 },
    { type: 'end' }
  ];

  // ------------------------------------------------------------------ helpers
  function owner(app, name) { return app.state.tiles[T(name)].owner; }
  function tile(app, name) { return app.state.tiles[T(name)]; }
  function isMove(d, from, to) { return d.kind === 'move' && d.from === T(from) && d.to === T(to); }

  // Performs an action for the player (used by "Skip step"), only if it is legal.
  function tryAct(app, action) {
    if (!E.apply(E.clone(app.state), action).ok) return false;
    app.act(action, { force: true });
    return true;
  }
  function tryMove(app, from, to, n) {
    var src = app.state.tiles[T(from)];
    return tryAct(app, { type: 'move', from: T(from), to: T(to), n: n == null ? src.troops - 1 : Math.min(n, src.troops - 1) });
  }
  function c0(t) { return '<b class="c0">' + t + '</b>'; }
  function c1(t) { return '<b class="c1">' + t + '</b>'; }
  function key(k) { return '<kbd class="hg-kbd">' + k + '</kbd>'; }

  // ------------------------------------------------------------------ the script
  // kind: info (Next button) · action (do what it says, or Skip) · wait (watch) · finish
  var STEPS = [
    {
      id: 'welcome', kind: 'info', title: 'Welcome, Commander!',
      body: function () {
        return '<p>This short guided battle teaches you the basics of Cornered! You command the ' + c0('Azure') +
          ' army (blue). Your opponent, ' + c1('Ember') + ' (orange), is a Recruit-level computer.</p>' +
          '<p>The coach will tell you what to do. If you get stuck, press <b>Skip step</b> and the coach will do it for you.</p>';
      }
    },
    {
      id: 'keeps', kind: 'info', title: 'Keeps', focus: ['B2', 'H8'],
      body: function () {
        return '<p>Your <b>Keep</b> at <b>B2</b> is your capital. Ember’s Keep is at <b>H8</b>.</p>' +
          '<p>Capture the enemy Keep and you win at once, so never leave yours weak. Keeps get +2 defense.</p>' +
          '<p>Ember has also sneaked a raiding party onto <b>D3</b>, right on your doorstep. Let’s deal with it.</p>';
      }
    },
    {
      id: 'place', kind: 'action', title: 'Muster your troops', focus: ['C2'],
      body: function (app) {
        return '<p>Every turn starts with <b>Muster</b>: you place reinforcements on your glowing tiles. You have <b>' + app.state.reinforcements + '</b> this turn.</p>' +
          '<p><b>Click C2</b> until it has <b>4 troops</b>.</p>';
      },
      nope: 'Click C2 to place your reinforcements there.',
      allow: function (k, d) { return k === 'place' && d.idx === T('C2'); },
      done: function (app) { return tile(app, 'C2').troops >= 4 || app.state.phase !== 'muster'; },
      auto: function (app) { tryAct(app, { type: 'place', idx: T('C2'), count: Math.max(1, 4 - tile(app, 'C2').troops) }); }
    },
    {
      id: 'place2', kind: 'action', title: 'One more', focus: ['B3'],
      body: function () {
        return '<p>Now put your last reinforcement on <b>B3</b>. A tile holds at most <b>5</b> troops.</p>' +
          '<p>When every reinforcement is placed, the Orders phase begins.</p>';
      },
      nope: 'Click B3 to place your last reinforcement.',
      allow: function (k, d) { return k === 'place' && d.idx === T('B3'); },
      done: function (app) { return app.state.phase !== 'muster'; },
      auto: function (app) {
        var s = app.state;
        if (s.phase !== 'muster') return;
        if (!tryAct(app, { type: 'place', idx: T('B3'), count: s.reinforcements })) tryAct(app, { type: 'endMuster' });
      }
    },
    {
      id: 'orders', kind: 'info', title: 'Orders',
      body: function (app) {
        return '<p>Now you give <b>Orders</b>. You have <b>' + app.state.ordersLeft + '</b> this turn: they are the diamonds in the turn panel.</p>' +
          '<p>An order sends troops from one of your tiles to a neighboring tile (up, down, left or right). At least 1 troop always stays behind. Moving into an empty tile <b>claims</b> it.</p>';
      }
    },
    {
      id: 'claim', kind: 'action', title: 'Claim a Village', focus: ['C2', 'D2'],
      body: function () {
        return '<p><b>Villages</b> give you +1 reinforcement and +1 Glory every turn while they are connected to your Keep.</p>' +
          '<p><b>Select C2</b>, then <b>click the Village at D2</b> to send all 3 troops and claim it.</p>';
      },
      nope: 'Select C2, then click D2 (send all its troops).',
      allow: function (k, d, app) { return isMove(d, 'C2', 'D2') && d.n === tile(app, 'C2').troops - 1; },
      done: function (app) { return owner(app, 'D2') === 0; },
      auto: function (app) { tryMove(app, 'C2', 'D2'); }
    },
    {
      id: 'forecast', kind: 'info', title: 'Battle forecasts', focus: ['D3'],
      enter: function (app) {
        var t = tile(app, 'D2');
        if (t.owner === 0 && t.troops >= 2 && app.state.phase === 'orders') { app.selected = T('D2'); app.send = null; }
      },
      body: function () {
        return '<p>With D2 selected, enemy tiles you could attack turn <b style="color:#ff9aa6">red</b>. The badge on <b>D3</b> shows the battle: <b>your attack vs their defense</b>.</p>' +
          '<p>There is no luck in Cornered! The bigger number wins, and <b>ties go to the defender</b>. Right now this attack would fail, so let’s get some help first.</p>';
      }
    },
    {
      id: 'support', kind: 'action', title: 'Support', focus: ['B3', 'C3'],
      body: function () {
        return '<p>Every <b>other</b> tile of yours touching the target adds <b>half its troops</b> (rounded down) to the attack as <b>support</b>.</p>' +
          '<p><b>Select B3</b> and <b>send 2 troops to C3</b>, right next to D3.</p>';
      },
      nope: 'Select B3, then click C3 (send 2 troops).',
      allow: function (k, d) { return isMove(d, 'B3', 'C3') && d.n >= 2; },
      done: function (app) { return owner(app, 'C3') === 0; },
      auto: function (app) { tryMove(app, 'B3', 'C3'); }
    },
    {
      id: 'attack', kind: 'action', title: 'Attack!', focus: ['D2', 'D3'],
      body: function () {
        return '<p><b>Select D2</b> and <b>attack D3</b> with 2 troops. With C3’s support it’s <b>3 vs 2</b>: a win.</p>' +
          '<p>The loser is wiped out; the winner loses half as many troops as the loser had. Each enemy tile you capture also earns <b>+1 Glory</b>.</p>';
      },
      nope: 'Select D2, then click D3 (send 2 troops).',
      allow: function (k, d) { return isMove(d, 'D2', 'D3') && d.n >= 2; },
      done: function (app) { return owner(app, 'D3') === 0; },
      auto: function (app) { tryMove(app, 'D2', 'D3'); }
    },
    {
      id: 'fortify', kind: 'action', title: 'Momentum & Fortify', focus: ['D3'], buttons: ['fortBtn'],
      body: function () {
        return '<p>Your first capture each turn gives you <b>Momentum</b>: the order is refunded, so you still have one left.</p>' +
          '<p>D3 is down to 1 troop. <b>Select D3</b> and press <b>Fortify</b> ' + key('F') + ' for +1 defense until your next turn.</p>';
      },
      nope: 'Select D3, then press Fortify.',
      allow: function (k, d) { return k === 'fortify' && d.idx === T('D3'); },
      done: function (app) { return tile(app, 'D3').fort || app.state.ordersLeft <= 0; },
      auto: function (app) { tryAct(app, { type: 'fortify', idx: T('D3') }); }
    },
    {
      id: 'end', kind: 'action', title: 'End your turn', buttons: ['endBtn'],
      body: function () {
        return '<p>Nicely done: a Village claimed, a raid crushed and your front line fortified.</p>' +
          '<p>Press <b>End turn</b> ' + key('E') + ' and watch how Ember responds.</p>';
      },
      nope: 'Press End turn.',
      allow: function (k) { return k === 'end'; },
      done: function (app) { return app.state.current !== 0 || app.state.turn > 1; },
      auto: function (app) { if (app.state.current === 0) tryAct(app, { type: 'end' }); }
    },
    {
      id: 'wait', kind: 'wait', title: 'Ember’s turn',
      body: function () { return '<p>Ember is mustering troops and giving orders. Watch the board…</p>'; },
      done: function (app) { return app.state.current === 0 && app.state.turn >= 3 && !app.busy; }
    },
    {
      id: 'glory', kind: 'info', title: 'Glory & income', focus: ['D2'],
      body: function (app) {
        var s = app.state, inc = s.income || E.computeIncome(s, 0);
        return '<p>Welcome back! Your turn begins by scoring <b>Glory</b> for each Village you hold (+1) and the Crown (+2). You have <b>' + s.glory[0] + ' / ' + s.gloryTarget + '</b>: first to ' + s.gloryTarget + ' wins.</p>' +
          '<p>You also get <b>' + inc.total + ' reinforcements</b>: 2, plus 1 per 3 connected tiles, plus 1 per Village and 1 for the Crown. Grow your land to grow your army.</p>';
      }
    },
    {
      id: 'muster', kind: 'action', title: 'Your call', buttons: ['autoBtn'],
      body: function (app) {
        return '<p>Place your <b>' + app.state.reinforcements + '</b> reinforcements on any glowing tiles, or press <b>Auto-place</b> ' + key('A') + ' and let your advisor decide.</p>' +
          '<p>Tip: shift-click fills a tile in one go.</p>';
      },
      nope: 'Place your reinforcements first (or press Auto-place).',
      allow: function (k) { return k === 'place' || k === 'auto' || k === 'done-muster'; },
      done: function (app) { return app.state.phase !== 'muster'; },
      auto: function (app) { if (app.state.phase === 'muster') app.tutOrig.autoPlace.call(app); }
    },
    {
      id: 'undo', kind: 'action', title: 'Undo',
      buttons: function (app) { return app.tut.moved ? ['undoBtn'] : []; },
      body: function (app) {
        if (app.tut.moved) return '<p>Changed your mind? Press <b>Undo</b>, the curved arrow at the top right, or ' + key('Z') + ' to take it back.</p><p>You can undo anything you did this turn, right up until you end it.</p>';
        return '<p>Make <b>any move</b> you like with one of your orders.</p><p>Don’t worry, you’ll get to take it back.</p>';
      },
      nope: function (app) { return app.tut.moved ? 'Press Undo to take your move back.' : 'Make a move with one of your tiles.'; },
      allow: function (k, d, app) { return app.tut.moved ? k === 'undo' : (k === 'move' || k === 'fortify'); },
      after: function (k, app) { if (k === 'move' || k === 'fortify') app.tut.moved = true; if (k === 'undo' && app.tut.moved) app.tut.undone = true; },
      done: function (app) { return !!app.tut.undone; }
    },
    {
      id: 'supply', kind: 'info', title: 'Supply lines & the Crown', focus: ['E5'],
      body: function () {
        return '<p>Keep your lands <b>connected</b> to your Keep. Tiles that are cut off can’t be reinforced, earn nothing, and lose a troop every turn.</p>' +
          '<p>Cutting the enemy’s supply line is a powerful attack, too. Finally, the <b>Crown</b> at E5 is worth +2 Glory and +1 reinforcement every turn: fight for it!</p>';
      }
    },
    {
      id: 'finish', kind: 'finish', title: 'Tutorial complete!',
      body: function () {
        return '<p>You know everything you need. Play on to finish this battle against the Recruit, or return to the main menu to start a real one.</p>' +
          '<p>The full rules are always under <b>How to play</b> ' + key('?') + '.</p>';
      }
    }
  ];

  function stepOf(app) { return app.tut ? STEPS[app.tut.step] : null; }
  function val(x, app) { return typeof x === 'function' ? x(app) : x; }

  // ------------------------------------------------------------------ App: tutorial control
  P.tutOn = function () { return !!(this.tut && this.tut.active && this.config && this.config.tutorial); };

  P.startTutorial = function () { this.startGame(config()); };

  P.tutGo = function (i) {
    if (!this.tut) return;
    this.tut.step = Math.max(0, Math.min(STEPS.length - 1, i));
    this.tut.moved = false;
    this.tut.undone = false;
    var st = stepOf(this);
    if (st.enter) st.enter(this);
    this.render();
    this.tutCheck();
  };

  // Called after every player action (and turn start): advances when the current step is done.
  P.tutCheck = function (kind) {
    if (!this.tutOn()) return;
    var st = stepOf(this);
    if (kind && st.after) { st.after(kind, this); this.renderControls(); }
    var guard = 0;
    while (st.done && st.done(this) && this.tut.step < STEPS.length - 1 && guard++ < STEPS.length) {
      this.tut.step++;
      this.tut.moved = false;
      this.tut.undone = false;
      st = stepOf(this);
      if (st.enter) st.enter(this);
      if (!this.instant) Sound.play('select');
      this.render();
    }
    this.renderCoach();
  };

  // Returns true if the player may do this; otherwise explains what to do instead.
  P.tutGate = function (kind, d) {
    if (!this.tutOn()) return true;
    if (kind === 'select' || kind === 'deselect' || kind === 'none' || kind === 'invalid') return true;
    var st = stepOf(this);
    if (st.allow && st.allow(kind, d || {}, this)) return true;
    var msg = st.kind === 'info' ? 'Read the coach’s tip, then press Next.' :
      st.kind === 'finish' ? 'Choose Play on or Main menu.' : val(st.nope, this) || 'Follow the coach’s instructions.';
    this.toast(msg, 'error');
    Sound.play('error');
    var c = this.coachEl;
    if (c && !this.instant) { c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); }
    return false;
  };

  P.tutorialAct = function (act) {
    if (act === 'tut-menu') { this.quitToTitle(); return; }
    if (act === 'tut-restart') { this.startTutorial(); return; }
    if (!this.tutOn()) return;
    var st = stepOf(this);
    if (act === 'tut-next') {
      if (st.kind === 'info') this.tutGo(this.tut.step + 1);
    } else if (act === 'tut-skip') {
      if (st.kind !== 'action' || this.animating || (this.busy && !this.instant)) return;
      if (!this.isHumanTurn()) return;
      var from = this.tut.step;
      if (st.auto) st.auto(this);
      // the step's own check may already have moved on; otherwise move on regardless
      if (this.tut && this.tut.step === from) this.tutGo(from + 1);
    } else if (act === 'tut-playon') {
      this.tut.active = false;
      this.renderCoach();
      this.render();
      this.toast('The battle is yours, Commander. Good luck!', 'good');
    }
  };

  P.renderCoach = function () {
    var el = this.coachEl;
    if (!el) {
      var grid = this.root.querySelector('.game-grid');
      if (!grid) return;
      el = this.coachEl = document.createElement('aside');
      el.className = 'coach hg-panel';
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-label', 'Tutorial coach');
      grid.appendChild(el);
    }
    var on = this.tutOn();
    el.hidden = !on;
    this.root.classList.toggle('tutorial-on', on);
    if (!on) return;
    var st = stepOf(this), n = this.tut.step, total = STEPS.length;
    var btns = '<button class="hg-btn hg-btn--ghost hg-btn--sm" data-act="tut-menu">Main menu</button>' +
      '<button class="hg-btn hg-btn--ghost hg-btn--sm" data-act="tut-restart">Restart</button><span class="grow"></span>';
    if (st.kind === 'info') btns += '<button class="hg-btn hg-btn--primary hg-btn--sm" data-act="tut-next">Next</button>';
    else if (st.kind === 'action') btns += '<button class="hg-btn hg-btn--sm" data-act="tut-skip" title="The coach does this step for you">Skip step</button>';
    else if (st.kind === 'finish') btns += '<button class="hg-btn hg-btn--primary hg-btn--sm" data-act="tut-playon">Play on</button>';
    var html = '<div class="coach-top"><span class="coach-tag">Tutorial</span><span class="coach-count">Step ' + (n + 1) + ' of ' + total + '</span></div>' +
      '<div class="coach-bar"><i style="width:' + Math.round((n + 1) / total * 100) + '%"></i></div>' +
      '<h3>' + st.title + '</h3><div class="coach-body">' + st.body(this) + '</div>' +
      (st.kind === 'wait' ? '<div class="coach-wait"><span class="hg-spinner"></span>Waiting for Ember…</div>' : '') +
      '<div class="coach-btns">' + btns + '</div>';
    if (el._html !== html) {
      el.innerHTML = html;
      el._html = html;
      el.setAttribute('data-step', st.id);
    }
  };

  // ------------------------------------------------------------------ App: hooks into the game
  var orig = {};
  ['tileClick', 'autoPlace', 'doneMuster', 'fortifySelected', 'undo', 'endTurn', 'save', 'startGame',
    'quitToTitle', 'onTurnStart', 'recordResult', 'renderBoard', 'renderControls', 'scriptedPlan'].forEach(function (k) { orig[k] = P[k]; });
  P.tutOrig = orig;

  P.startGame = function (cfg, existing) {
    if (cfg && cfg.tutorial) {
      this.tut = { step: 0, active: true, moved: false, undone: false };
      if (!existing) existing = buildState();
    } else {
      this.tut = null;
    }
    orig.startGame.call(this, cfg, existing);
    if (this.tut) this.tutGo(0);
    else this.renderCoach();
  };

  P.quitToTitle = function () {
    this.tut = null;
    orig.quitToTitle.call(this);
    this.renderCoach();
  };

  // The tutorial is practice: it never replaces the player's saved battle or touches their record.
  P.save = function () {
    if (this.config && this.config.tutorial) return;
    orig.save.call(this);
  };
  P.recordResult = function () {
    if (this.config && this.config.tutorial) return;
    orig.recordResult.call(this);
  };

  P.onTurnStart = function (preText, resumed) {
    orig.onTurnStart.call(this, preText, resumed);
    this.tutCheck('turn');
  };

  P.scriptedPlan = function () {
    var s = this.state;
    if (!this.config || !this.config.tutorial || s.turn !== 2 || s.current !== 1) return orig.scriptedPlan.call(this);
    var probe = E.clone(s);
    for (var i = 0; i < SCRIPT.length; i++) {
      if (!E.apply(probe, SCRIPT[i]).ok) return null; // the board went off-script: let the AI play
    }
    return SCRIPT.map(function (a) { return Object.assign({}, a); });
  };

  P.tileClick = function (idx, shift) {
    if (!this.tutOn() || !this.canAct()) return orig.tileClick.call(this, idx, shift);
    var s = this.state, t = s.tiles[idx], d = { idx: idx };
    if (s.phase === 'muster') d.kind = E.placeableTiles(s).indexOf(idx) >= 0 ? 'place' : 'invalid';
    else if (this.selected != null && E.targetsFrom(s, this.selected).indexOf(idx) >= 0) {
      d.kind = 'move'; d.from = this.selected; d.to = idx; d.n = this.sendCount();
    } else if (t.owner === s.current) d.kind = this.selected === idx ? 'deselect' : 'select';
    else d.kind = 'none';
    if (!this.tutGate(d.kind, d)) return;
    // during guided steps a shift-click places one troop at a time, so the counts stay as described
    var guided = stepOf(this).id !== 'muster';
    orig.tileClick.call(this, idx, guided ? false : shift);
    if (d.kind === 'place' || d.kind === 'move') this.tutCheck(d.kind);
  };

  function gated(name, kind, detail) {
    P[name] = function () {
      if (!this.tutOn() || !this.canAct()) return orig[name].apply(this, arguments);
      if (!this.tutGate(kind, detail ? detail(this) : {})) return;
      var before = this.undoStack.length, turn = this.state.turn, fort = JSON.stringify(this.state.tiles);
      orig[name].apply(this, arguments);
      // only report the action if it actually happened
      var happened = this.undoStack.length !== before || this.state.turn !== turn || JSON.stringify(this.state.tiles) !== fort;
      if (happened) this.tutCheck(kind);
    };
  }
  gated('autoPlace', 'auto');
  gated('doneMuster', 'done-muster');
  gated('fortifySelected', 'fortify', function (app) { return { idx: app.selected != null ? app.selected : app.hover }; });
  gated('undo', 'undo');

  P.endTurn = function () {
    if (!this.tutOn() || !this.canAct()) return orig.endTurn.apply(this, arguments);
    if (!this.tutGate('end', {})) return;
    this.act({ type: 'end' }); // no "are you sure?" during the lesson
    this.tutCheck('end');
  };

  // Highlight the tiles and buttons the current step is about.
  P.renderBoard = function () {
    orig.renderBoard.call(this);
    if (!this.tutOn() || !this.tileEls) return;
    var st = stepOf(this), focus = {};
    (val(st.focus, this) || []).forEach(function (n) { focus[T(n)] = true; });
    for (var i = 0; i < this.tileEls.length; i++) this.tileEls[i].classList.toggle('tut-focus', !!focus[i]);
  };
  P.renderControls = function () {
    orig.renderControls.call(this);
    var on = this.tutOn(), list = on ? val(stepOf(this).buttons, this) || [] : [], self = this;
    ['autoBtn', 'doneBtn', 'fortBtn', 'undoBtn', 'endBtn'].forEach(function (b) {
      if (self.$[b]) self.$[b].classList.toggle('tut-focus', list.indexOf(b) >= 0);
    });
    if (this.coachEl || on) this.renderCoach();
  };

  C.Tutorial = { STEPS: STEPS, ROWS: ROWS, SCRIPT: SCRIPT, T: T, config: config, buildState: buildState };
})(typeof window !== 'undefined' ? window : this);
