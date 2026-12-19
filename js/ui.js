/*
 * Cornered! — user interface
 * Builds the whole single-page app inside a root element:
 *   var app = Cornered.App.mount(document.getElementById('app'));
 * Options: { storage, instant, sound } (used by the test-suite).
 */
(function (root) {
  'use strict';
  var C = root.Cornered, E = C.Engine, AI = C.AI, Sound = C.Sound;
  var R = E.RULES, TER = E.TERRAIN;
  var doc = root.document;

  var KEYS = { settings: 'cornered.settings.v1', save: 'cornered.save.v1', records: 'cornered.records.v1', setup: 'cornered.setup.v1' };
  var DEFAULT_SETTINGS = { sound: true, volume: 0.6, anim: 'normal', forecast: true, confirmEnd: true, patterns: false, coords: false };
  var ANIM_MS = { off: 0, fast: 170, normal: 330, slow: 560 };
  var ARMY = ['Azure', 'Ember'];
  var LENGTHS = {
    quick: { glory: 15, rounds: 20, name: 'Quick' },
    standard: { glory: 20, rounds: 30, name: 'Standard' },
    epic: { glory: 30, rounds: 40, name: 'Epic' }
  };
  var DEFAULT_SETUP = { mode: 'ai', level: 'normal', side: 0, names: ['', ''], mapId: 'classic', seed: 1, first: 'random', length: 'standard', cpu0: 'normal', cpu1: 'hard' };

  // ------------------------------------------------------------------ icons
  var ICONS = {
    keep: '<path d="M3 21V9h2V5h2.5v2h2V5h5v2h2V5H19v4h2v12h-6.5v-4.5a2.5 2.5 0 0 0-5 0V21z"/>',
    hill: '<path d="M1 20c2.5-5 5-8 8.5-8 2.2 0 3.6 1.2 4.8 2.6C15.6 12 17.2 10 19 10c2 0 3.2 3.5 4 10z"/>',
    rock: '<path d="M1 21L8.5 6l3.5 6 2.5-4L23 21z"/><path d="M8.5 6l2.3 4.4-1.3.6-1-1.3-1.5 1.2-.8-.9z" fill="#fff" opacity=".35"/><path d="M14.5 8l1.8 3-1 .4-.8-.8-1 .7z" fill="#fff" opacity=".3"/>',
    village: '<path d="M3 11.5L12 4l9 7.5V21h-6v-6H9v6H3z"/>',
    crown: '<path d="M2.5 8.5l5 4L12 4l4.5 8.5 5-4L19.5 18h-15z"/><path d="M4.5 19.5h15V22h-15z"/>',
    shield: '<path d="M12 2l8 3v6.2c0 5-3.4 9.3-8 10.8-4.6-1.5-8-5.8-8-10.8V5z"/>',
    star: '<path d="M12 2.5l2.9 6.2 6.8.7-5.1 4.6 1.5 6.7L12 17.3l-6.1 3.4 1.5-6.7-5.1-4.6 6.8-.7z"/>',
    sword: '<path d="M21 3v4.5L10.8 17.7l1.6 1.6-1.4 1.4-2.3-2.3-2.6 2.6.7.7-1.4 1.4-3.5-3.5 1.4-1.4.7.7 2.6-2.6-2.3-2.3 1.4-1.4 1.6 1.6L16.5 3z"/>',
    cut: '<path fill-rule="evenodd" d="M12 2L1 21h22zM11 9h2v6h-2zm0 8h2v2h-2z"/>',
    bolt: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
    menu: '<path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/>',
    sound: '<path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/>',
    mute: '<path d="M3 9v6h4l5 5V4L7 9zm13.6 3l2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/>',
    help: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 17h-2v-2h2zm2.1-7.8l-.9.9c-.7.7-1.2 1.3-1.2 2.9h-2v-.5c0-1.1.5-2.1 1.2-2.8l1.2-1.3A2 2 0 0 0 12 7a2 2 0 0 0-2 2H8a4 4 0 0 1 8 0c0 .9-.4 1.7-.9 2.2z"/>',
    gear: '<path fill-rule="evenodd" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.4-2.9c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>',
    undo: '<path d="M12.5 8c-2.6 0-5 1-6.9 2.6L2 7v9h9l-3.6-3.6A8 8 0 0 1 20.4 16l2.4-.8A10.5 10.5 0 0 0 12.5 8z"/>',
    flag: '<path d="M5 21V3h2v1h12l-2 4.5L19 13H7v8z"/>',
    close: '<path d="M6.4 5L5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    users: '<path d="M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8 0a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM1 20c0-3.5 3.1-6 7-6s7 2.5 7 6zm15.5-6c-.5 0-1 0-1.5.1 1.2 1.2 2 2.7 2 4.4V20h6c0-3.3-2.9-6-6.5-6z"/>',
    cpu: '<path fill-rule="evenodd" d="M9 2h6v2h-2v2h5a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5V4H9zm0 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM8 16v1.5h8V16z"/>',
    back: '<path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/>',
    book: '<path d="M2 4.6c3-1.3 6.4-1.1 9 .9V20c-2.6-1.7-6-1.9-9-.8zM22 4.6c-3-1.3-6.4-1.1-9 .9V20c2.6-1.7 6-1.9 9-.8z"/>',
    shuffle: '<path d="M17 3l4 4-4 4V8h-2.3l-7 9H3v-2h3.7l7-9H17zm0 10l4 4-4 4v-3h-3.3l-2.2-2.8 1.3-1.6 1.9 2.4H17zM3 7h4.7l2.2 2.8-1.3 1.6L6.7 9H3z"/>',
    trophy: '<path fill-rule="evenodd" d="M7 3h10v2h4v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 15v3h3v3H8v-3h3v-3a5 5 0 0 1-3.7-3H7a4 4 0 0 1-4-4V5h4zm-2 4v1a2 2 0 0 0 2 2V7zm14 0h-2v3a2 2 0 0 0 2-2z"/>',
    learn: '<path d="M12 3L1 9l11 6 9-4.9V17h2V9zM5 13.2v4L12 21l7-3.8v-4L12 17z"/>',
    refresh: '<path d="M17.7 6.3A8 8 0 1 0 19.9 13h-2.1A6 6 0 1 1 12 6c1.7 0 3.1.7 4.2 1.8L13 11h7V4z"/>'
  };
  var TERRAIN_ICON = { plain: null, hill: 'hill', village: 'village', crown: 'crown', keep: 'keep', rock: 'rock' };
  var TERRAIN_DESC = {
    plain: 'Open ground. No special effects.',
    hill: 'High ground: +1 defense to whoever holds it.',
    village: '+1 reinforcement and +1 Glory at the start of each of your turns, while supplied.',
    crown: 'The heart of the realm: +1 reinforcement and +2 Glory each turn, while supplied.',
    keep: 'A capital: +2 defense and the source of all supply. If it falls, the game is lost.',
    rock: 'Mountains are impassable.'
  };

  function sprite() {
    var s = '<svg class="sprite" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">';
    for (var k in ICONS) s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + ICONS[k] + '</symbol>';
    return s + '</svg>';
  }
  function icon(name, cls) { return '<svg class="i ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function memoryStorage() {
    var data = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); },
      removeItem: function (k) { delete data[k]; }
    };
  }
  function defaultStorage() {
    try {
      var ls = root.localStorage;
      ls.setItem('cornered.probe', '1');
      ls.removeItem('cornered.probe');
      return ls;
    } catch (e) { return memoryStorage(); }
  }

  // ------------------------------------------------------------------ tile markup
  function tileInner(terrain, coord) {
    var ic = TERRAIN_ICON[terrain];
    return '<span class="ter">' + (ic ? '<svg aria-hidden="true"><use href="#i-' + ic + '"/></svg>' : '') + '</span>' +
      '<span class="num"></span><span class="pips"><i></i><i></i><i></i><i></i><i></i></span>' +
      '<span class="b-fort"><svg aria-hidden="true"><use href="#i-shield"/></svg></span>' +
      '<span class="b-cut"><svg aria-hidden="true"><use href="#i-cut"/></svg></span>' +
      '<span class="b-plus">+</span><span class="fc"></span><span class="co">' + (coord || '') + '</span>';
  }

  var CH_TERRAIN = { '.': 'plain', h: 'hill', v: 'village', C: 'crown', K: 'keep', '#': 'rock' };
  /*
   * A static mini board for previews and the rules. Each row is a string of space separated tokens:
   *   [a|b][troops][terrain .hvCK#][flags]   flags: * fort, ! cut off, @ selected, > attack target,
   *   s supporting, + placeable, ~ move target.   e.g.  "a5K", "b3h*", ".", "#", "a4s"
   */
  function miniBoard(rows, extraClass) {
    var cells = rows.map(function (r) { return r.trim().split(/\s+/); });
    var cols = cells[0].length;
    var out = '<div class="mini ' + (cells.length !== cols ? 'rect ' : '') + (extraClass || '') + '" style="--cols:' + cols + '" aria-hidden="true">';
    cells.forEach(function (row) {
      row.forEach(function (tok) {
        var m = /^([ab])?(\d)?([.hvCK#])?([*!@>s+~]*)$/.exec(tok) || [];
        var owner = m[1] === 'a' ? 0 : m[1] === 'b' ? 1 : -1;
        var troops = m[2] ? +m[2] : 0;
        var terrain = CH_TERRAIN[m[3] || '.'];
        var flags = m[4] || '';
        var cls = ['tile', 't-' + terrain, owner >= 0 ? 'own-' + owner : 'neutral'];
        if (flags.indexOf('*') >= 0) cls.push('fort');
        if (flags.indexOf('!') >= 0) cls.push('cut');
        if (flags.indexOf('@') >= 0) cls.push('selected');
        if (flags.indexOf('>') >= 0) cls.push('tg-attack', 'tg-win');
        if (flags.indexOf('s') >= 0) cls.push('supporting');
        if (flags.indexOf('+') >= 0) cls.push('placeable');
        if (flags.indexOf('~') >= 0) cls.push('tg-claim');
        var pips = '';
        for (var i = 0; i < 5; i++) pips += '<i' + (i < troops ? ' class="on"' : '') + '></i>';
        var ic = TERRAIN_ICON[terrain];
        out += '<div class="' + cls.join(' ') + '"><span class="ter">' + (ic ? '<svg><use href="#i-' + ic + '"/></svg>' : '') + '</span>' +
          '<span class="num">' + (owner >= 0 ? troops : '') + '</span><span class="pips">' + pips + '</span>' +
          '<span class="b-fort"><svg><use href="#i-shield"/></svg></span><span class="b-cut"><svg><use href="#i-cut"/></svg></span><span class="b-plus">+</span></div>';
      });
    });
    return out + '</div>';
  }

  function mapTokens(rows) {
    return rows.map(function (r) {
      return r.split('').map(function (ch) { return ch === 'A' ? 'a3K' : ch === 'B' ? 'b3K' : ch; }).join(' ');
    });
  }

  var HERO = [
    '.  a1 .   .   .   .   .   .   .',
    'a2 a5K a3 a2 a1h .   .   .   .',
    '.  a2  a1 a3v* a4 .  .   #   .',
    '.  a1h .  a2  .   #  b2  .   .',
    'v  .   .  a3h b4C b5h b1 .   v',
    '.  .   .  #   b3  b2 b2  b1h .',
    '.  #   .  .   .   b2v b3 b2  .',
    '.  .   .  .   h   b1 b4  b5K b2',
    '.  .   .  .   .   .  .   b1  .'
  ];

  // ------------------------------------------------------------------ templates
  function template() {
    return sprite() +
      '<div class="app-bg"></div>' +
      // title
      '<section class="screen screen-title hg-title" data-screen="title">' +
        '<div class="hg-title-words">' +
          '<div class="logo"><div class="logo-mark"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
          '<h1 class="logo-text">CORNERED<span>!</span></h1><p class="hg-tagline">Supply lines · Sieges · Glory</p></div>' +
          // The title menu, in the order every Hatch game uses.
          '<nav class="hg-menu" aria-label="Main menu">' +
            '<button class="hg-btn hg-btn--primary hg-btn--lg" data-act="continue" data-ref="continueBtn" hidden>' + HG.icon('play') + '<span class="hg-btn-text"><span>Continue</span><span class="hg-btn-sub" data-ref="continueSub"></span></span></button>' +
            '<button class="hg-btn hg-btn--primary hg-btn--lg" data-act="new-game" data-ref="newBtn">' + HG.icon('plus') + 'New game</button>' +
            '<button class="hg-btn hg-btn--ghost" data-act="tutorial">' + HG.icon('learn') + 'Tutorial</button>' +
            '<button class="hg-btn hg-btn--ghost" data-act="rules">' + HG.icon('book') + 'How to play</button>' +
            '<button class="hg-btn hg-btn--ghost" data-act="settings">' + HG.icon('settings') + 'Settings</button>' +
          '</nav>' +
          '<div class="hg-records" data-ref="records"></div>' +
        '</div>' +
        '<div class="title-board-wrap hg-title-art"><div class="title-board">' + miniBoard(HERO) + '</div></div>' +
      '</section>' +
      // setup
      '<section class="screen screen-setup hg-setup" data-screen="setup">' +
        '<div class="hg-setup-card">' +
          '<div class="hg-setup-head"><button class="hg-icon-btn" data-act="to-title" title="Back to the main menu" aria-label="Back">' + HG.icon('back') + '</button><h2>New game</h2></div>' +
          '<div class="hg-setup-body" data-ref="setupBody"></div>' +
          '<div class="hg-setup-foot"><span class="hg-setup-summary" data-ref="setupSummary"></span><button class="hg-btn hg-btn--primary hg-btn--lg" data-act="start" data-ref="startBtn">' + icon('flag') + 'Start battle</button></div>' +
        '</div>' +
      '</section>' +
      // game
      '<section class="screen screen-game" data-screen="game">' +
        // The top bar every Hatch game uses: Menu and the name at left, status in the middle,
        // then the game's own group (Cornered has Undo), a thin line, and Sound, Log,
        // How to play and Settings at right.
        '<header class="hg-topbar">' +
          '<div class="hg-topbar-start">' +
            '<button class="hg-icon-btn" data-act="menu" title="Menu (Esc)" aria-label="Menu">' + HG.icon('menu') + '</button>' +
            '<div class="hg-brand brand" title="Cornered!"><span class="hg-brand-mark" aria-hidden="true">' + HG.icon('flag') + '</span><span class="hg-brand-name">CORNERED<em>!</em></span></div>' +
          '</div>' +
          '<div class="hg-topbar-status" role="status" data-ref="meta"></div>' +
          '<div class="hg-topbar-end">' +
            '<button class="hg-icon-btn" data-act="undo" data-ref="undoBtn" title="Undo (Z or Ctrl+Z)" aria-label="Undo">' + HG.icon('undo') + '</button>' +
            '<span class="hg-topbar-sep" aria-hidden="true"></span>' +
            '<button class="hg-icon-btn hg-phone-hide" data-act="toggle-sound" data-ref="soundBtn" title="Sound on or off (M)" aria-label="Sound" aria-pressed="true"></button>' +
            '<button class="hg-icon-btn hg-phone-hide cn-log-btn" data-act="log" data-ref="logBtn" title="Battle log (L)" aria-label="Battle log">' + HG.icon('log') + '</button>' +
            '<button class="hg-icon-btn hg-phone-hide" data-act="rules" title="How to play (?)" aria-label="How to play">' + HG.icon('help') + '</button>' +
            '<button class="hg-icon-btn" data-act="settings" title="Settings" aria-label="Settings">' + HG.icon('settings') + '</button>' +
          '</div>' +
        '</header>' +
        '<div class="game-grid">' +
          '<aside class="side side-left">' +
            '<div class="hg-player pcard c0 hg-p0" data-ref="p0"></div>' +
            '<div class="turn-card hg-panel" data-ref="turnCard"></div>' +
            '<div class="hg-player pcard c1 hg-p1" data-ref="p1"></div>' +
          '</aside>' +
          '<main class="board-area"><div class="board-frame" data-ref="frame">' +
            '<div class="board" data-ref="board" role="grid" aria-label="Battlefield"></div>' +
            '<div class="fx" data-ref="fx"></div>' +
          '</div></main>' +
          '<aside class="side side-right">' +
            '<div class="inspector hg-panel" data-ref="inspector" aria-live="polite"></div>' +
            '<div class="log hg-panel"><h3>Battle log</h3><ol class="hg-log" data-ref="log"></ol></div>' +
          '</aside>' +
        '</div>' +
        '<footer class="hg-actionbar">' +
          '<div class="hg-prompt" data-ref="hint" aria-live="polite"></div>' +
          '<div class="hg-actions">' +
            '<div class="hg-stepper" data-ref="sendCtl" title="Troops to send ([ and ])"><button data-act="send-dec" aria-label="Send fewer">' + HG.icon('minus') + '</button><span class="hg-stepper-val" data-ref="sendVal"></span><button data-act="send-inc" aria-label="Send more">' + HG.icon('plus') + '</button><span class="hg-stepper-label">to send</span></div>' +
            '<button class="hg-btn" data-act="auto" data-ref="autoBtn" title="Let your advisor place your reinforcements">Auto-place<kbd class="hg-kbd">A</kbd></button>' +
            '<button class="hg-btn" data-act="done-muster" data-ref="doneBtn">Done placing<kbd class="hg-kbd">D</kbd></button>' +
            '<button class="hg-btn" data-act="fortify" data-ref="fortBtn">' + icon('shield') + 'Fortify<kbd class="hg-kbd">F</kbd></button>' +
            '<button class="hg-btn hg-btn--primary" data-act="end" data-ref="endBtn">End turn<kbd class="hg-kbd">E</kbd></button>' +
          '</div>' +
        '</footer>' +
        '<div class="hg-turn-banner" data-ref="banner"></div>' +
      '</section>' +
      '<aside class="hg-drawer" data-ref="logDrawer" aria-label="Battle log">' +
        '<div class="hg-drawer-head"><h2>Battle log</h2><button class="hg-icon-btn" data-act="log" aria-label="Close the log">' + HG.icon('close') + '</button></div>' +
        '<div class="hg-drawer-body"><ol class="hg-log" data-ref="logDrawerList"></ol></div>' +
      '</aside>' +
      '<div class="hg-modal-layer" data-ref="modalLayer" hidden><div class="hg-modal" role="dialog" aria-modal="true" data-ref="modal"></div></div>' +
      '<div class="hg-toasts" data-ref="toasts" aria-live="assertive"></div>' +
      '<canvas class="confetti" data-ref="confetti" hidden></canvas>';
  }

  // ------------------------------------------------------------------ App
  function App(rootEl, opts) {
    opts = opts || {};
    this.root = rootEl;
    this.opts = opts;
    this.storage = opts.storage || defaultStorage();
    this.instant = !!opts.instant;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, this.load(KEYS.settings) || {});
    if (opts.sound === false) this.settings.sound = false;
    this.setup = Object.assign({}, DEFAULT_SETUP, this.load(KEYS.setup) || {});
    this.setup.names = (this.setup.names || ['', '']).slice(0, 2);
    this.state = null;
    this.config = null;
    this.undoStack = [];
    this.selected = null;
    this.send = null;
    this.hover = null;
    this.busy = false;
    this.animating = false;
    this.session = 0;
    this.timers = [];
    this.screen = null;
    this.modalKind = null;
    this.rulesPage = 0;
    this.chartKey = 'tiles';
    this.logShown = -1;
    this.build();
    this.applySettings();
    this.showScreen('title');
  }

  App.prototype.load = function (key) {
    try { var v = this.storage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  };
  App.prototype.store = function (key, value) {
    try { this.storage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
  };

  App.prototype.build = function () {
    var self = this;
    this.root.classList.add('cornered-app');
    this.root.innerHTML = template();
    this.$ = {};
    Array.prototype.forEach.call(this.root.querySelectorAll('[data-ref]'), function (el) { self.$[el.getAttribute('data-ref')] = el; });
    this.onClick = function (e) { self.handleClick(e); };
    this.onKey = function (e) { self.handleKey(e); };
    this.onBoardOver = function (e) {
      var t = e.target.closest && e.target.closest('.tile');
      var idx = t ? +t.getAttribute('data-idx') : null;
      if (idx !== self.hover) { self.hover = idx; self.renderHover(); }
    };
    this.onBoardLeave = function () { self.hover = null; self.renderHover(); };
    this.onBoardContext = function (e) { e.preventDefault(); if (self.selected != null) { self.deselect(); } };
    this.onBoardKey = function (e) { self.handleBoardKey(e); };
    this.onResize = function () { if (self.$.confetti && !self.$.confetti.hidden) self.sizeConfetti(); };
    this.root.addEventListener('click', this.onClick);
    doc.addEventListener('keydown', this.onKey);
    root.addEventListener('resize', this.onResize);
    this.$.board.addEventListener('mouseover', this.onBoardOver);
    this.$.board.addEventListener('mouseleave', this.onBoardLeave);
    this.$.board.addEventListener('contextmenu', this.onBoardContext);
    this.$.board.addEventListener('keydown', this.onBoardKey);
    this.$.setupBody.addEventListener('input', function (e) {
      var i = e.target.getAttribute('data-name');
      if (i != null) { self.setup.names[+i] = e.target.value.slice(0, 18); self.store(KEYS.setup, self.setup); }
      if (e.target.getAttribute('data-ref-seed') != null) {
        var v = parseInt(e.target.value, 10);
        if (v > 0) { self.setup.seed = v; self.refreshRandomPreview(); }
      }
    });
    this.$.modal.addEventListener('change', function (e) { self.handleModalChange(e); });
    this.$.modal.addEventListener('input', function (e) { if (e.target.name === 'volume') self.handleModalChange(e); });
    this.$.modalLayer.addEventListener('mousedown', function (e) {
      if (e.target === self.$.modalLayer && !self.modalLocked) self.closeModal();
    });
  };

  App.prototype.destroy = function () {
    this.cancelTimers();
    this.root.removeEventListener('click', this.onClick);
    doc.removeEventListener('keydown', this.onKey);
    root.removeEventListener('resize', this.onResize);
    this.root.innerHTML = '';
    this.root.classList.remove('cornered-app');
  };

  // ------------------------------------------------------------------ timing helpers
  App.prototype.later = function (fn, ms) {
    if (this.instant) { fn(); return; }
    var self = this, id = setTimeout(function () {
      var i = self.timers.indexOf(id);
      if (i >= 0) self.timers.splice(i, 1);
      fn();
    }, ms || 0);
    this.timers.push(id);
  };
  App.prototype.cancelTimers = function () {
    this.timers.forEach(function (t) { clearTimeout(t); });
    this.timers = [];
  };
  App.prototype.animMs = function () { return this.instant ? 0 : ANIM_MS[this.settings.anim] || 0; };

  // ------------------------------------------------------------------ screens
  App.prototype.showScreen = function (name) {
    this.screen = name;
    Array.prototype.forEach.call(this.root.querySelectorAll('.screen'), function (s) {
      s.classList.toggle('active', s.getAttribute('data-screen') === name);
    });
    if (name === 'title') this.renderTitle();
    if (name === 'setup') this.renderSetup();
  };

  App.prototype.hasSave = function () {
    var s = this.load(KEYS.save);
    return !!(s && s.state && s.config && s.state.phase !== 'over');
  };

  App.prototype.renderTitle = function () {
    var saved = this.hasSave() && this.load(KEYS.save);
    this.$.continueBtn.hidden = !saved;
    if (saved) this.$.continueSub.textContent = 'Round ' + saved.state.round + ' · ' + saved.config.names.join(' vs ');
    // Only one gold button: Continue when there's a battle to go back to, else New game.
    this.$.newBtn.classList.toggle('hg-btn--primary', !saved);
    var rec = this.load(KEYS.records) || {}, parts = [];
    ['easy', 'normal', 'hard'].forEach(function (l) {
      var r = rec[l];
      if (r && (r.w || r.l || r.d)) parts.push('<span class="hg-record">' + AI.LEVELS[l].name + ' <b>' + r.w + '–' + r.l + '</b>' + (r.d ? ' (' + r.d + ' drawn)' : '') + '</span>');
    });
    if (rec.local) parts.push('<span class="hg-record">Local battles <b>' + rec.local + '</b></span>');
    this.$.records.innerHTML = parts.length ? parts.join('') : '<span class="hg-record">No battles fought yet. Your record will appear here.</span>';
  };

  // ------------------------------------------------------------------ setup screen
  App.prototype.renderSetup = function () {
    var s = this.setup, ai = s.mode === 'ai';
    function seg(name, options) {
      return '<div class="hg-seg" role="radiogroup">' + options.map(function (o) {
        var on = String(s[name]) === String(o.v);
        var pc = o.cls === 'c0' || o.cls === 'c1' ? ' hg-seg-pc hg-p' + o.cls.slice(1) : '';
        return '<button type="button" role="radio" aria-checked="' + on + '" class="' + (on ? 'on ' : '') + (o.cls || '') + pc + '" data-act="setup" data-key="' + name + '" data-val="' + o.v + '">' + o.label + (o.small ? '<small>' + o.small + '</small>' : '') + '</button>';
      }).join('') + '</div>';
    }
    var html = '';
    var levels = [{ v: 'easy', label: 'Recruit', small: 'Gentle' }, { v: 'normal', label: 'Captain', small: 'Solid' }, { v: 'hard', label: 'Warlord', small: 'Ruthless' }];
    html += '<div class="hg-field"><span class="hg-label">Mode</span>' + seg('mode', [{ v: 'ai', label: 'Vs Computer' }, { v: 'local', label: 'Two Players' }, { v: 'cpu', label: 'AI vs AI' }]) + '</div>';
    if (s.mode === 'cpu') {
      html += '<div class="hg-field"><span class="hg-label">Azure computer</span>' + seg('cpu0', levels) + '</div>';
      html += '<div class="hg-field"><span class="hg-label">Ember computer</span>' + seg('cpu1', levels) + '</div>';
    } else if (ai) {
      html += '<div class="hg-field"><span class="hg-label">Opponent</span>' + seg('level', [
        { v: 'easy', label: 'Recruit', small: 'Gentle' }, { v: 'normal', label: 'Captain', small: 'Solid' }, { v: 'hard', label: 'Warlord', small: 'Ruthless' }]) + '</div>';
      html += '<div class="hg-field"><span class="hg-label">Your army</span>' + seg('side', [{ v: 0, label: 'Azure', cls: 'c0' }, { v: 1, label: 'Ember', cls: 'c1' }]) + '</div>';
      html += '<div class="hg-field"><span class="hg-label">Your name</span><div class="name-wrap c' + s.side + '"><input class="hg-input" maxlength="18" placeholder="Commander" data-name="' + s.side + '" value="' + esc(s.names[s.side]) + '"></div></div>';
    } else {
      html += '<div class="hg-field"><span class="hg-label">Commanders</span><div class="names">' +
        '<div class="name-wrap c0"><input class="hg-input" maxlength="18" placeholder="Azure" data-name="0" value="' + esc(s.names[0]) + '" aria-label="Azure commander name"></div>' +
        '<div class="name-wrap c1"><input class="hg-input" maxlength="18" placeholder="Ember" data-name="1" value="' + esc(s.names[1]) + '" aria-label="Ember commander name"></div></div></div>';
    }
    html += '<div class="hg-field"><span class="hg-label">First move</span>' + seg('first', [{ v: 'random', label: 'Coin toss' }, { v: 0, label: 'Azure', cls: 'c0' }, { v: 1, label: 'Ember', cls: 'c1' }]) + '</div>';
    html += '<div class="hg-field hg-field--wide"><span class="hg-label">Battlefield</span><div class="maps">';
    E.MAPS.concat([{ id: 'random', name: 'Random', blurb: 'A fresh battlefield every time.' }]).forEach(function (m) {
      var rows = m.id === 'random' ? E.generateMap(s.seed).rows : m.rows;
      html += '<button type="button" class="map-card' + (s.mapId === m.id ? ' on' : '') + '" data-act="setup" data-key="mapId" data-val="' + m.id + '"' + (m.id === 'random' ? ' data-ref-random' : '') + '>' +
        '<span class="map-prev">' + miniBoard(mapTokens(rows)) + '</span><b>' + esc(m.name) + '</b><span>' + esc(m.blurb) + '</span></button>';
    });
    html += '</div>';
    if (s.mapId === 'random') {
      html += '<div class="seed-row"><span class="hg-label">Seed</span><input class="hg-input" type="number" min="1" data-ref-seed value="' + s.seed + '" aria-label="Map seed">' +
        '<button type="button" class="hg-btn" data-act="reroll">' + icon('shuffle') + 'Reroll</button></div>';
    }
    html += '</div>';
    html += '<div class="hg-field hg-field--wide"><span class="hg-label">Game length</span>' + seg('length', [
      { v: 'quick', label: 'Quick', small: '15 Glory · 20 rounds' }, { v: 'standard', label: 'Standard', small: '20 Glory · 30 rounds' }, { v: 'epic', label: 'Epic', small: '30 Glory · 40 rounds' }]) + '</div>';
    this.$.setupBody.innerHTML = html;
    var L = LENGTHS[s.length] || LENGTHS.standard;
    this.$.setupSummary.textContent = (ai ? 'You vs ' + AI.LEVELS[s.level].name : s.mode === 'cpu' ? AI.LEVELS[s.cpu0].name + ' vs ' + AI.LEVELS[s.cpu1].name + ' (spectating)' : 'Hot-seat duel') + ' · ' +
      (s.mapId === 'random' ? 'Random #' + s.seed : E.getMapDef(s.mapId).name) + ' · ' + L.name;
  };

  App.prototype.refreshRandomPreview = function () {
    var card = this.$.setupBody.querySelector('[data-ref-random] .map-prev');
    if (card) card.innerHTML = miniBoard(mapTokens(E.generateMap(this.setup.seed).rows));
    this.store(KEYS.setup, this.setup);
  };

  App.prototype.setupChange = function (key, val) {
    if (key === 'side' || key === 'first' && val !== 'random') val = +val;
    this.setup[key] = val;
    if (key === 'mapId' && val === 'random' && !this.setup.seed) this.setup.seed = 1 + Math.floor(Math.random() * 99999);
    this.store(KEYS.setup, this.setup);
    this.renderSetup();
  };

  App.prototype.configFromSetup = function () {
    var s = this.setup, L = LENGTHS[s.length] || LENGTHS.standard, names;
    if (s.mode === 'ai') {
      names = ['', ''];
      names[s.side] = (s.names[s.side] || '').trim() || 'You';
      names[1 - s.side] = AI.LEVELS[s.level].name;
    } else if (s.mode === 'cpu') {
      names = [ARMY[0] + ' ' + AI.LEVELS[s.cpu0].name, ARMY[1] + ' ' + AI.LEVELS[s.cpu1].name];
    } else {
      names = [(s.names[0] || '').trim() || 'Azure', (s.names[1] || '').trim() || 'Ember'];
    }
    return {
      mode: s.mode, level: s.level, levels: s.mode === 'cpu' ? [s.cpu0, s.cpu1] : null,
      humanSide: s.mode === 'ai' ? s.side : null, names: names,
      mapId: s.mapId, seed: s.seed, first: s.first, gloryTarget: L.glory, maxRounds: L.rounds, length: s.length
    };
  };

  // ------------------------------------------------------------------ game lifecycle
  App.prototype.startGame = function (config, existing) {
    this.cancelTimers();
    this.session++;
    this.closeModal(true);
    this.config = config;
    var first = config.first === 'random' ? (Math.random() < 0.5 ? 0 : 1) : +config.first;
    this.state = existing || E.createGame({
      mapId: config.mapId, seed: config.seed, firstPlayer: first,
      maxRounds: config.maxRounds, gloryTarget: config.gloryTarget
    });
    this.undoStack = [];
    this.selected = null;
    this.send = null;
    this.hover = null;
    this.busy = false;
    this.animating = false;
    this.logShown = -1;
    this.stopConfetti();
    this.showScreen('game');
    this.buildBoard();
    this.render();
    this.save();
    if (this.state.phase === 'over') { this.onGameOver(true); return; }
    var pre = !existing && config.first === 'random' ? 'Coin toss: ' + this.name(this.state.current) + ' moves first' : null;
    this.onTurnStart(pre, !!existing);
  };

  App.prototype.continueGame = function () {
    var saved = this.load(KEYS.save);
    if (!saved || !saved.state || !saved.config) { this.toast('No saved battle found.', 'error'); return; }
    this.startGame(saved.config, saved.state);
  };

  App.prototype.save = function () {
    if (!this.state || !this.config) return;
    if (this.state.phase === 'over') { this.storage.removeItem(KEYS.save); return; }
    this.store(KEYS.save, { v: 1, config: this.config, state: this.state });
  };

  App.prototype.isHuman = function (p) {
    if (!this.config || this.config.mode === 'local') return true;
    if (this.config.mode === 'cpu') return false;
    return p === this.config.humanSide;
  };
  App.prototype.levelFor = function (p) {
    return this.config.levels ? this.config.levels[p] : this.config.level;
  };
  App.prototype.isHumanTurn = function () {
    return this.state && this.state.phase !== 'over' && this.isHuman(this.state.current);
  };
  App.prototype.canAct = function () { return this.isHumanTurn() && !this.busy && !this.animating && !this.modalKind; };
  App.prototype.name = function (p) { return this.config ? this.config.names[p] : ARMY[p]; };

  App.prototype.quitToTitle = function () {
    this.cancelTimers();
    this.session++;
    this.busy = false;
    this.closeModal(true);
    this.stopConfetti();
    this.toggleLog(false);
    this.showScreen('title');
  };

  App.prototype.onTurnStart = function (preText, resumed) {
    var s = this.state;
    this.undoStack = [];
    this.selected = null;
    this.send = null;
    this.render();
    if (s.phase === 'over') return;
    if (!resumed || preText) this.banner(s.current, preText);
    if (!this.isHuman(s.current)) {
      if (this.config.mode === 'cpu') {
        var self = this, token = this.session;
        this.busy = true;
        var id = setTimeout(function () {
          var k = self.timers.indexOf(id);
          if (k >= 0) self.timers.splice(k, 1);
          if (token === self.session) self.runAI();
        }, 0);
        this.timers.push(id);
      } else this.runAI();
    } else if (!resumed) {
      Sound.play('turn');
    }
  };

  App.prototype.banner = function (p, pre) {
    if (this.instant || !this.settings.anim || this.settings.anim === 'off') return;
    var b = this.$.banner, s = this.state;
    var who = this.config.mode === 'ai' && p === this.config.humanSide ? 'Your turn' : this.name(p) + (/s$/i.test(this.name(p)) ? '’' : '’s') + ' turn';
    b.className = 'hg-turn-banner hg-p' + p;
    b.innerHTML = '<div class="hg-turn-banner-small">' + esc(pre || 'Round ' + s.round + (s.maxRounds ? ' of ' + s.maxRounds : '')) + '</div><div class="hg-turn-banner-big">' + esc(who) + '</div>';
    void b.offsetWidth;
    b.classList.add('is-showing');
  };

  // ------------------------------------------------------------------ AI turn
  App.prototype.runAI = function () {
    var self = this, token = this.session;
    this.busy = true;
    this.selected = null;
    this.render();
    var think = this.instant ? 0 : (this.settings.anim === 'off' ? 250 : 700);
    this.later(function () {
      if (token !== self.session || !self.state) return;
      var plan;
      try { plan = self.scriptedPlan() || AI.planTurn(self.state, self.levelFor(self.state.current)); } catch (e) { plan = [{ type: 'end' }]; }
      var i = 0;
      var step = function () {
        if (token !== self.session) return;
        // the computer waits while a menu or dialog is open
        if (self.modalKind && !self.instant) { self.later(step, 250); return; }
        var s = self.state;
        if (s.phase === 'over') { self.busy = false; self.onGameOver(); return; }
        var a = i < plan.length ? plan[i++] : { type: 'end' };
        var r = E.apply(s, a);
        if (!r.ok) { a = { type: 'end' }; r = E.endTurn(s); i = plan.length; }
        self.flashTiles(a);
        self.present(r.events, function () {
          if (token !== self.session) return;
          self.save();
          if (self.state.phase === 'over') { self.busy = false; self.onGameOver(); return; }
          if (a.type === 'end') { self.busy = false; self.onTurnStart(); return; }
          self.later(step, self.delayFor(a));
        });
      };
      step();
    }, think);
  };

  // Hook for scripted opponents (the tutorial); null means "let the AI decide".
  App.prototype.scriptedPlan = function () { return null; };

  App.prototype.delayFor = function (a) {
    if (this.instant) return 0;
    var ms = this.animMs();
    if (a.type === 'place') return ms ? 90 + ms * 0.25 : 90;
    if (a.type === 'endMuster') return 200;
    return ms ? 380 + ms * 0.6 : 380;
  };

  App.prototype.flashTiles = function (a) {
    if (this.instant) return;
    var self = this, list = [];
    if (a.type === 'move') list = [a.from, a.to];
    if (a.type === 'fortify') list = [a.idx];
    list.forEach(function (i) {
      var el = self.tileEls[i];
      if (!el) return;
      el.classList.remove('recent'); void el.offsetWidth; el.classList.add('recent');
      self.later(function () { el.classList.remove('recent'); }, 1600);
    });
  };

  // ------------------------------------------------------------------ human actions
  App.prototype.act = function (action, opts) {
    opts = opts || {};
    var s = this.state, self = this;
    if (!this.canAct() && !opts.force) return { ok: false, error: 'Not your turn.' };
    var snapshot = JSON.stringify(s);
    var r = E.apply(s, action);
    if (!r.ok) {
      this.toast(r.error, 'error');
      Sound.play('error');
      return r;
    }
    if (action.type === 'end') this.undoStack = [];
    else this.undoStack.push(snapshot);
    // keep the army selected when it marches on
    if (action.type === 'move') {
      var dst = s.tiles[action.to];
      this.selected = (s.phase === 'orders' && s.ordersLeft > 0 && dst.owner === s.current && dst.troops >= 2) ? action.to : null;
      this.send = null;
    } else if (action.type === 'fortify') {
      this.selected = null;
    }
    this.present(r.events, function () {
      self.save();
      if (self.state.phase === 'over') self.onGameOver();
      else if (action.type === 'end') self.onTurnStart();
    });
    return r;
  };

  App.prototype.tileClick = function (idx, shift) {
    if (!this.state || this.state.phase === 'over') return;
    if (!this.isHumanTurn()) { this.toast(this.name(this.state.current) + ' is taking their turn…'); return; }
    if (!this.canAct()) return;
    var s = this.state, t = s.tiles[idx];
    if (s.phase === 'muster') {
      if (E.placeableTiles(s).indexOf(idx) >= 0) {
        this.act({ type: 'place', idx: idx, count: shift ? R.CAP : 1 });
      } else if (t.owner === s.current) {
        Sound.play('error');
        this.toast(t.troops >= R.CAP ? 'That tile is already at the ' + R.CAP + '-troop limit.' : 'That tile is cut off from your Keep and can’t be reinforced.', 'error');
      } else {
        Sound.play('error');
        this.toast('Place reinforcements on your own glowing tiles.', 'error');
      }
      return;
    }
    if (this.selected != null && E.targetsFrom(s, this.selected).indexOf(idx) >= 0) {
      this.act({ type: 'move', from: this.selected, to: idx, n: this.sendCount() });
      return;
    }
    if (t.owner === s.current) {
      if (this.selected === idx) { this.deselect(); return; }
      this.selected = idx;
      this.send = null;
      Sound.play('select');
      if (t.troops < 2 && s.ordersLeft > 0) this.toast('A lone troop can’t move, but you can Fortify it (F).');
      this.render();
      return;
    }
    if (this.selected != null) this.deselect();
  };

  App.prototype.deselect = function () {
    if (this.selected == null) return;
    this.selected = null;
    this.send = null;
    Sound.play('deselect');
    this.render();
  };

  App.prototype.sendMax = function () {
    if (this.selected == null) return 0;
    return Math.max(0, this.state.tiles[this.selected].troops - 1);
  };
  App.prototype.sendCount = function () {
    var max = this.sendMax();
    return this.send == null ? max : clamp(this.send, 1, max);
  };
  App.prototype.adjustSend = function (d) {
    var max = this.sendMax();
    if (max < 1) return;
    this.send = clamp(this.sendCount() + d, 1, max);
    Sound.play('click');
    this.render();
  };

  App.prototype.fortifySelected = function () {
    if (!this.canAct() || this.state.phase !== 'orders') return;
    var idx = this.selected != null ? this.selected : this.hover;
    if (idx == null || this.state.tiles[idx].owner !== this.state.current) { this.toast('Select one of your tiles to fortify.', 'error'); Sound.play('error'); return; }
    this.act({ type: 'fortify', idx: idx });
  };

  App.prototype.autoPlace = function () {
    if (!this.canAct() || this.state.phase !== 'muster') return;
    var plan = AI.planTurn(this.state, 'normal', this.state.turn);
    var self = this, places = plan.filter(function (a) { return a.type === 'place'; });
    if (!places.length) { this.act({ type: 'endMuster' }); return; }
    var snapshot = JSON.stringify(this.state), events = [];
    places.forEach(function (a) { var r = E.apply(self.state, a); if (r.ok) events = events.concat(r.events); });
    if (this.state.phase === 'muster') events = events.concat(E.endMuster(this.state).events);
    this.undoStack.push(snapshot);
    this.present(events, function () { self.save(); });
  };

  App.prototype.doneMuster = function () {
    if (!this.canAct() || this.state.phase !== 'muster') return;
    this.act({ type: 'endMuster' });
  };

  App.prototype.undo = function () {
    if (!this.canAct() || !this.undoStack.length) return;
    this.state = JSON.parse(this.undoStack.pop());
    this.selected = null;
    this.send = null;
    Sound.play('undo');
    this.render();
    this.save();
  };

  App.prototype.endTurn = function () {
    var self = this;
    if (this.state && this.state.phase === 'over') { this.showGameOver(); return; }
    if (!this.canAct()) return;
    var s = this.state;
    var unused = s.phase === 'muster' ? s.reinforcements + ' reinforcement' + (s.reinforcements === 1 ? '' : 's') :
      (s.ordersLeft > 0 ? s.ordersLeft + ' order' + (s.ordersLeft === 1 ? '' : 's') : null);
    if (this.settings.confirmEnd && unused) {
      this.confirm('End your turn?', 'You still have <b>' + unused + '</b> left. ' + (s.phase === 'muster' ? 'Unplaced reinforcements are lost.' : 'Unused orders are lost.'), 'End turn', false, function () {
        self.act({ type: 'end' });
      });
      return;
    }
    this.act({ type: 'end' });
  };

  App.prototype.resign = function () {
    var self = this, p = this.config.mode === 'ai' ? this.config.humanSide : this.state.current;
    this.confirm('Resign the battle?', esc(this.name(p)) + ' will concede and ' + esc(this.name(1 - p)) + ' will be declared the winner.', 'Resign', true, function () {
      self.cancelTimers();
      self.session++;
      self.busy = false;
      E.resign(self.state, p);
      self.render();
      self.onGameOver();
    });
  };

  App.prototype.restart = function () {
    var self = this;
    this.confirm('Restart the battle?', 'The current battle will be abandoned and a new one started with the same settings.', 'Restart', true, function () {
      self.startGame(self.config);
    });
  };

  // ------------------------------------------------------------------ game over
  App.prototype.onGameOver = function (silent) {
    var s = this.state, self = this;
    this.busy = false;
    this.selected = null;
    this.render();
    this.save();
    if (silent) { this.showGameOver(); return; }
    this.recordResult();
    var humanWon = this.config.mode !== 'ai' ? s.winner >= 0 : s.winner === this.config.humanSide;
    this.later(function () {
      Sound.play(humanWon ? 'victory' : (s.winner === -1 ? 'turn' : 'defeat'));
      if (humanWon) self.confetti(s.winner);
      self.showGameOver();
    }, this.instant ? 0 : 900);
  };

  App.prototype.recordResult = function () {
    var rec = this.load(KEYS.records) || {}, s = this.state;
    if (this.config.mode === 'cpu') return;
    if (this.config.mode === 'ai') {
      var r = rec[this.config.level] || { w: 0, l: 0, d: 0 };
      if (s.winner === -1) r.d++;
      else if (s.winner === this.config.humanSide) r.w++;
      else r.l++;
      rec[this.config.level] = r;
    } else {
      rec.local = (rec.local || 0) + 1;
    }
    this.store(KEYS.records, rec);
  };

  App.prototype.reasonText = function () {
    var s = this.state, w = s.winner;
    if (w === -1) return 'Time ran out with both sides perfectly matched.';
    var you = this.config.mode === 'ai' && w === this.config.humanSide;
    var subj = you ? 'You' : this.name(w);
    switch (s.winReason) {
      case 'keep': return subj + ' stormed the enemy Keep in round ' + s.round + '.';
      case 'glory': return subj + ' reached ' + s.gloryTarget + ' Glory in round ' + s.round + '.';
      case 'score': return 'The round limit was reached. ' + subj + ' led on Glory.';
      case 'resign': return this.name(1 - w) + ' resigned.';
      default: return '';
    }
  };

  App.prototype.showGameOver = function () {
    var s = this.state, w = s.winner, title, cls;
    if (w === -1) { title = 'Stalemate'; cls = 'draw'; }
    else if (this.config.mode === 'ai') { title = w === this.config.humanSide ? 'Victory!' : 'Defeat'; cls = 'c' + w + ' hg-p' + w; }
    else { title = this.name(w) + ' wins!'; cls = 'c' + w + ' hg-p' + w; }
    var st = s.stats, a = E.score(s, 0), b = E.score(s, 1);
    function row(label, v0, v1, lowBetter) {
      var best0 = lowBetter ? v0 < v1 : v0 > v1, best1 = lowBetter ? v1 < v0 : v1 > v0;
      return '<tr><td>' + label + '</td><td class="' + (best0 ? 'hg-best' : '') + '">' + v0 + '</td><td class="' + (best1 ? 'hg-best' : '') + '">' + v1 + '</td></tr>';
    }
    var html = '<div class="hg-modal-head"><h2>Results</h2><button class="hg-icon-btn" data-act="close-modal" aria-label="Close">' + HG.icon('close') + '</button></div><div class="hg-modal-body">' +
      '<div class="hg-results-hero go-hero ' + cls + '"><div class="hg-results-icon" aria-hidden="true">' + HG.icon(w === -1 ? 'flag' : 'trophy') + '</div><h2 class="hg-results-title">' + esc(title) + '</h2><p class="hg-results-sub">' + esc(this.reasonText()) + '</p></div>' +
      '<div class="hg-table-wrap"><table class="hg-table go-stats"><thead><tr><th></th><th class="c0">' + esc(this.name(0)) + '</th><th class="c1">' + esc(this.name(1)) + '</th></tr></thead><tbody>' +
      row('Glory', a.glory, b.glory) + row('Tiles held', a.tiles, b.tiles) + row('Troops on the field', a.troops, b.troops) +
      row('Tiles captured', st.captures[0], st.captures[1]) + row('Attacks won', st.attackWins[0] + ' / ' + st.attacks[0], st.attackWins[1] + ' / ' + st.attacks[1]) +
      row('Enemy troops defeated', st.killed[0], st.killed[1]) + row('Troops lost', st.lost[0], st.lost[1], true) +
      '</tbody></table></div>' +
      '<div class="hg-seg hg-seg--sm hg-seg--inline chart-tabs" data-ref-tabs>' + ['tiles', 'troops', 'glory'].map(function (k) {
        return '<button type="button" data-act="chart" data-val="' + k + '" class="' + (this.chartKey === k ? 'on' : '') + '">' + { tiles: 'Territory', troops: 'Troops', glory: 'Glory' }[k] + '</button>';
      }, this).join('') + '</div>' +
      '<div data-ref-chart>' + this.chartSVG(this.chartKey) + '</div>' +
      '</div><div class="hg-modal-foot"><button class="hg-btn hg-btn--ghost" data-act="to-title">Main menu</button><button class="hg-btn hg-btn--ghost" data-act="close-modal">View board</button><span class="hg-spacer"></span>' +
      '<button class="hg-btn" data-act="new-same-mode">New game</button><button class="hg-btn hg-btn--primary" data-act="rematch">' + HG.icon('refresh') + 'Rematch</button></div>';
    this.openModal('gameover', html, { wide: true });
  };

  App.prototype.chartSVG = function (key) {
    var hist = (this.state.stats.history || []).slice();
    hist.push({ tiles: [E.countTiles(this.state, 0), E.countTiles(this.state, 1)], troops: [E.countTroops(this.state, 0), E.countTroops(this.state, 1)], glory: this.state.glory.slice() });
    var W = 640, H = 180, P = 28, max = 1;
    hist.forEach(function (h) { var v = h[key] || [0, 0]; max = Math.max(max, v[0], v[1]); });
    if (key === 'glory') max = Math.max(max, this.state.gloryTarget);
    max = Math.ceil(Math.max(4, max) / 4) * 4; // five whole-number labels, never "1, 1, 1, 0, 0"
    var n = Math.max(1, hist.length - 1);
    function pt(i, v) { return (P + (W - 2 * P) * i / n).toFixed(1) + ',' + (H - P - (H - 2 * P) * v / max).toFixed(1); }
    var out = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + key + ' over time">';
    for (var g = 0; g <= 4; g++) {
      var y = (P + (H - 2 * P) * g / 4).toFixed(1);
      out += '<line class="grid" x1="' + P + '" x2="' + (W - P) + '" y1="' + y + '" y2="' + y + '"/>';
      out += '<text x="4" y="' + (+y + 4) + '">' + Math.round(max * (4 - g) / 4) + '</text>';
    }
    [0, 1].forEach(function (p) {
      var pts = hist.map(function (h, i) { return pt(i, (h[key] || [0, 0])[p]); });
      out += '<polygon class="a' + p + '" points="' + pt(0, 0) + ' ' + pts.join(' ') + ' ' + pt(hist.length - 1, 0) + '"/>';
      out += '<polyline class="l' + p + '" points="' + pts.join(' ') + '"/>';
    });
    out += '<text x="' + (W - P) + '" y="' + (H - 8) + '" text-anchor="end">turns →</text></svg>';
    return out;
  };

  // ------------------------------------------------------------------ board
  App.prototype.buildBoard = function () {
    var s = this.state, html = '';
    for (var i = 0; i < s.tiles.length; i++) {
      html += '<button type="button" class="tile" data-idx="' + i + '" tabindex="' + (i === s.keeps[0] ? 0 : -1) + '" role="gridcell">' + tileInner(s.tiles[i].terrain, E.tileName(s, i)) + '</button>';
    }
    this.$.board.style.setProperty('--cols', s.size);
    this.$.board.innerHTML = html;
    this.tileEls = Array.prototype.slice.call(this.$.board.children);
    this.tileParts = this.tileEls.map(function (el) {
      return { num: el.querySelector('.num'), pips: el.querySelectorAll('.pips i'), fc: el.querySelector('.fc') };
    });
  };

  App.prototype.render = function () {
    if (!this.state || !this.tileEls) return;
    this.renderBoard();
    this.renderPlayers();
    this.renderTurnCard();
    this.renderControls();
    this.renderHint();
    this.renderInspector();
    this.renderLog();
    var s = this.state;
    this.$.meta.textContent = s.map.name + (s.map.id === 'random' ? ' (seed ' + s.map.seed + ')' : '') + ' · Round ' + s.round + (s.maxRounds ? ' / ' + s.maxRounds : '') + ' · First to ' + s.gloryTarget + ' Glory';
    this.$.frame.className = 'board-frame' + (s.phase !== 'over' ? ' turn-' + s.current : '');
  };

  App.prototype.renderBoard = function () {
    var s = this.state, human = this.canAct() || (this.isHumanTurn() && this.animating);
    var sup = [E.supplied(s, 0), E.supplied(s, 1)];
    var placeable = {}, targets = {}, i;
    if (human && s.phase === 'muster') E.placeableTiles(s).forEach(function (k) { placeable[k] = true; });
    if (human && this.selected != null && s.phase === 'orders') E.targetsFrom(s, this.selected).forEach(function (k) { targets[k] = true; });
    var sendN = this.sendCount();
    this.$.board.classList.toggle('interactive', !!human);
    for (i = 0; i < s.tiles.length; i++) {
      var t = s.tiles[i], el = this.tileEls[i], parts = this.tileParts[i];
      var cls = 'tile t-' + t.terrain + (t.owner >= 0 ? ' own-' + t.owner : ' neutral');
      if (t.owner === s.current && human) cls += ' own-cur';
      if (t.fort) cls += ' fort';
      if (t.owner >= 0 && !sup[t.owner][i]) cls += ' cut';
      if (placeable[i]) cls += ' placeable';
      if (i === this.selected) cls += ' selected';
      var fcText = '';
      if (targets[i]) {
        cls += ' target';
        if (t.owner === -1) cls += ' tg-claim';
        else if (t.owner === s.current) cls += ' tg-move';
        else {
          var f = E.forecast(s, this.selected, i, sendN);
          cls += ' tg-attack ' + (f.win ? 'tg-win' : 'tg-lose');
          fcText = f.attack + ' vs ' + f.defense;
        }
      }
      if (el.className.indexOf('recent') >= 0) cls += ' recent';
      if (el.className !== cls) el.className = cls;
      var num = t.owner >= 0 ? String(t.troops) : '';
      if (parts.num.textContent !== num) parts.num.textContent = num;
      for (var p = 0; p < 5; p++) {
        var on = p < t.troops;
        if (parts.pips[p].classList.contains('on') !== on) parts.pips[p].classList.toggle('on', on);
      }
      if (parts.fc.textContent !== fcText) parts.fc.textContent = fcText;
      el.setAttribute('aria-label', this.describeTile(i, sup));
    }
  };

  App.prototype.describeTile = function (i, sup) {
    var s = this.state, t = s.tiles[i];
    var txt = E.tileName(s, i) + ', ' + TER[t.terrain].name;
    if (t.owner >= 0) {
      txt += ', ' + ARMY[t.owner] + ' ' + t.troops + ' troop' + (t.troops === 1 ? '' : 's');
      if (t.fort) txt += ', fortified';
      if (sup && !sup[t.owner][i]) txt += ', cut off';
    } else if (t.terrain !== 'rock') txt += ', empty';
    if (i === this.selected) txt += ', selected';
    return txt;
  };

  App.prototype.renderPlayers = function () {
    var s = this.state, self = this;
    [0, 1].forEach(function (p) {
      var el = self.$['p' + p];
      var inc = E.computeIncome(s, p), rate = E.gloryRate(s, p), troops = E.countTroops(s, p), tiles = E.countTiles(s, p);
      var cut = 0, sup = E.supplied(s, p);
      s.tiles.forEach(function (t, i) { if (t.owner === p && !sup[i]) cut++; });
      var target = s.gloryTarget, g = s.glory[p];
      var fill = clamp(g / target * 100, 0, 100), proj = clamp(rate / target * 100, 0, 100 - fill);
      var sub = !self.isHuman(p) ? ARMY[p] + ' · Computer (' + AI.LEVELS[self.levelFor(p)].name + ')' : (self.config.mode === 'ai' ? ARMY[p] + ' · You' : ARMY[p] + ' · Commander');
      var active = s.phase !== 'over' && s.current === p;
      var flag = s.phase === 'over' ? '' : (!self.isHuman(p) ? 'THINKING' : 'TO MOVE');
      el.className = 'hg-player pcard c' + p + ' hg-p' + p + (active ? ' is-active' : '');
      var keepT = s.tiles[s.keeps[p]];
      var html = '<div class="hg-player-head"><div class="pc-swatch">' + icon(self.isHuman(p) ? 'flag' : 'cpu') + '</div><div class="pc-titles"><div class="hg-player-name">' + esc(self.name(p)) + '</div><div class="hg-player-sub">' + esc(sub) + '</div></div><span class="hg-turn-flag">' + flag + '</span></div>' +
        '<div class="glory" title="Glory: first to ' + target + ' wins"><div class="glory-top">' + icon('star') + '<b>' + g + '</b> / ' + target + ' Glory<span class="rate">' + (rate ? '+' + rate + ' next turn' : 'no income') + '</span></div>' +
        '<div class="glory-bar"><i class="fill" style="width:' + fill + '%"></i><i class="proj" style="left:' + fill + '%;width:' + proj + '%"></i></div></div>' +
        '<div class="hg-stats"><div class="hg-stat"><b>' + troops + '</b><span>Troops</span></div><div class="hg-stat"><b>' + tiles + '</b><span>Tiles</span></div><div class="hg-stat" title="Reinforcements next turn"><b>+' + inc.total + '</b><span>Income</span></div></div>';
      var warns = [];
      if (cut) warns.push(cut + ' tile' + (cut > 1 ? 's' : '') + ' cut off');
      if (keepT.owner === p && E.defenseOf(s, s.keeps[p]) <= 4 && E.neighbors(s, s.keeps[p]).some(function (n) { return s.tiles[n].owner === 1 - p; })) warns.push('Keep under threat');
      if (warns.length) html += '<div class="pc-warn">' + icon('cut') + warns.join(' · ') + '</div>';
      if (el._html !== html) { el.innerHTML = html; el._html = html; }
    });
  };

  App.prototype.renderTurnCard = function () {
    var s = this.state, html;
    if (s.phase === 'over') {
      html = '<div class="tc-round"><span>Round <b>' + s.round + '</b></span><span>Battle over</span></div>' +
        '<button class="hg-btn" data-act="results">' + icon('trophy') + 'Results</button>';
    } else {
      // one diamond per order; a bonus order from Momentum shows as an extra white diamond
      var muster = s.phase === 'muster', pips = '';
      var base = s.turn === 1 ? R.FIRST_TURN_ORDERS : R.ORDERS, total = Math.max(s.ordersLeft, base);
      for (var i = 0; i < total; i++) pips += '<i class="' + (i < s.ordersLeft ? 'on' : '') + (i >= base ? ' bonus' : '') + '"></i>';
      html = '<div class="tc-round"><span>Round <b>' + s.round + '</b>' + (s.maxRounds ? ' / ' + s.maxRounds : '') + '</span><span class="' + 'c' + s.current + '">' + esc(this.name(s.current)) + '</span></div>' +
        '<div class="phases"><div class="phase ' + (muster ? 'on' : 'done') + '">Muster<small>' + (muster ? s.reinforcements + ' to place' : 'done') + '</small></div>' +
        '<div class="phase ' + (muster ? '' : 'on') + '">Orders<small>' + (muster ? (s.ordersLeft + ' ready') : s.ordersLeft + ' left') + '</small><div class="orders-pips">' + pips + '</div></div></div>' +
        '<div class="momentum ' + (s.momentumUsed ? 'used' : '') + '">' + icon('bolt') + (s.momentumUsed ? 'Momentum spent this turn' : 'Momentum: first capture refunds an order') + '</div>';
    }
    if (this.$.turnCard._html !== html) { this.$.turnCard.innerHTML = html; this.$.turnCard._html = html; }
  };

  App.prototype.renderControls = function () {
    var s = this.state, can = this.canAct(), over = s.phase === 'over';
    var muster = s.phase === 'muster', orders = s.phase === 'orders';
    this.$.autoBtn.hidden = !muster || over;
    this.$.doneBtn.hidden = !muster || over;
    this.$.autoBtn.disabled = this.$.doneBtn.disabled = !can;
    this.$.fortBtn.hidden = !orders || over;
    var fortTarget = this.selected;
    this.$.fortBtn.disabled = !can || s.ordersLeft <= 0 || fortTarget == null || s.tiles[fortTarget].fort;
    this.$.undoBtn.disabled = !can || over || !this.undoStack.length;
    var max = this.sendMax();
    var showSend = can && orders && this.selected != null && max >= 1 && s.ordersLeft > 0;
    this.$.sendCtl.hidden = !showSend;
    if (showSend) {
      var n = this.sendCount();
      this.$.sendVal.textContent = n;
      this.$.sendCtl.querySelector('[data-act="send-dec"]').disabled = n <= 1;
      this.$.sendCtl.querySelector('[data-act="send-inc"]').disabled = n >= max;
      this.$.sendCtl.querySelector('.hg-stepper-label').textContent = n === max ? 'to send (all)' : 'to send';
    }
    var end = this.$.endBtn;
    if (over) {
      end.innerHTML = icon('trophy') + 'Results';
      end.disabled = false;
      end.classList.remove('hg-btn--pulse');
    } else {
      end.innerHTML = 'End turn<kbd class="hg-kbd">E</kbd>';
      end.disabled = !can;
      end.classList.toggle('hg-btn--pulse', can && orders && s.ordersLeft === 0);
    }
  };

  App.prototype.renderHint = function () {
    var s = this.state, html;
    var who = '<span class="who c' + s.current + '">' + esc(this.name(s.current)) + '</span>';
    if (s.phase === 'over') html = 'The battle is over. ' + esc(this.reasonText());
    else if (!this.isHumanTurn()) html = '<span class="hg-spinner"></span>' + who + ' is plotting their moves…';
    else if (s.phase === 'muster') html = (this.config.mode === 'local' ? who + ' — ' : '') + '<b>Muster:</b> place <b>' + s.reinforcements + '</b> reinforcement' + (s.reinforcements === 1 ? '' : 's') + ' on your glowing tiles. Shift-click to fill a tile.';
    else if (s.ordersLeft <= 0) html = 'No orders left. <b>End your turn</b> when ready.';
    else if (this.selected == null) html = (this.config.mode === 'local' ? who + ' — ' : '') + '<b>Orders (' + s.ordersLeft + ' left):</b> select one of your tiles to move, claim, attack or fortify.';
    else {
      var t = s.tiles[this.selected];
      html = t.troops >= 2 ? 'Send <b>' + this.sendCount() + '</b> troop' + (this.sendCount() === 1 ? '' : 's') + ' to an adjacent tile. <span style="color:#ff9aa6">Red</span> tiles are attacks: the badge shows attack vs defense. Esc to cancel.' :
        'This tile has a single troop. <b>Fortify</b> it (F) for +1 defense, or pick another tile.';
    }
    var spin = '<span class="hg-spinner"></span>';
    html = html.indexOf(spin) === 0 ? spin + '<span>' + html.slice(spin.length) + '</span>' : '<span>' + html + '</span>';
    if (this.$.hint._html !== html) { this.$.hint.innerHTML = html; this.$.hint._html = html; }
  };

  App.prototype.renderHover = function () {
    if (!this.state) return;
    // highlight supporters for a hovered attack target
    var s = this.state, self = this;
    Array.prototype.forEach.call(this.$.board.querySelectorAll('.supporting'), function (el) { el.classList.remove('supporting'); });
    if (this.hover != null && this.selected != null && this.canAct() && s.phase === 'orders') {
      var t = s.tiles[this.hover];
      if (t.owner === 1 - s.current && E.targetsFrom(s, this.selected).indexOf(this.hover) >= 0) {
        E.supporters(s, this.selected, this.hover, s.current).forEach(function (k) { self.tileEls[k].classList.add('supporting'); });
      }
    }
    this.renderInspector();
  };

  App.prototype.renderInspector = function () {
    var s = this.state, html, idx = this.hover != null ? this.hover : this.selected;
    if (this.selected != null && this.hover != null && s.phase === 'orders' && this.canAct() && E.targetsFrom(s, this.selected).indexOf(this.hover) >= 0) {
      html = this.forecastHTML(this.selected, this.hover);
    } else if (idx != null) {
      html = this.tileInfoHTML(idx);
    } else {
      html = '<h3>Field Guide</h3><div class="legend">' +
        '<div><span class="sw" style="background:linear-gradient(160deg,var(--p0),var(--p0-lo))"></span>' + esc(this.name(0)) + ' (Azure)</div>' +
        '<div><span class="sw" style="background:linear-gradient(160deg,var(--p1),var(--p1-lo))"></span>' + esc(this.name(1)) + ' (Ember)</div>' +
        ['keep', 'crown', 'village', 'hill', 'rock'].map(function (k) {
          return '<div><span class="sw t-' + k + '" style="background:rgba(255,255,255,.06)">' + icon(TERRAIN_ICON[k]) + '</span><span><b style="color:var(--text)">' + TER[k].name + '</b> — ' + TERRAIN_DESC[k] + '</span></div>';
        }).join('') +
        '<div><span class="sw" style="color:var(--gold)">' + icon('shield') + '</span>Fortified: +1 defense until its owner’s next turn.</div>' +
        '<div><span class="sw" style="color:#ffd0d6">' + icon('cut') + '</span>Cut off from its Keep: no reinforcements, loses 1 troop per turn.</div>' +
        '</div><p class="ins-desc">Hover over any tile for details.</p>';
    }
    if (this.$.inspector._html !== html) { this.$.inspector.innerHTML = html; this.$.inspector._html = html; }
  };

  App.prototype.tileInfoHTML = function (i) {
    var s = this.state, t = s.tiles[i], ter = TER[t.terrain];
    var owner = t.owner >= 0 ? '<span style="color:var(--p' + t.owner + '-hi)">' + esc(this.name(t.owner)) + '</span> · ' + t.troops + ' troop' + (t.troops === 1 ? '' : 's') : (t.terrain === 'rock' ? 'Impassable' : 'Unclaimed');
    var html = '<h3>Tile ' + E.tileName(s, i) + '</h3><div class="ins-title"><span class="ico">' + (TERRAIN_ICON[t.terrain] ? icon(TERRAIN_ICON[t.terrain]) : icon('flag')) + '</span><div><b>' + ter.name + '</b><small>' + owner + '</small></div></div>';
    if (t.terrain !== 'rock') {
      var parts = [t.troops + ' troops'];
      if (ter.def) parts.push('+' + ter.def + ' ' + ter.name.toLowerCase());
      if (t.fort) parts.push('+' + R.FORT_BONUS + ' fortified');
      html += '<dl class="ins-rows"><dt>Defense</dt><dd>' + (t.owner >= 0 ? E.defenseOf(s, i) + ' <span style="color:var(--muted);font-weight:500">(' + parts.join(' ') + ')</span>' : (ter.def ? '+' + ter.def + ' bonus' : '—')) + '</dd>';
      if (t.owner >= 0) {
        var sup = E.supplied(s, t.owner)[i];
        html += '<dt>Supply</dt><dd style="color:' + (sup ? 'var(--ok)' : '#ff9aa6') + '">' + (sup ? 'Connected' : 'Cut off!') + '</dd>';
      }
      if (ter.glory || ter.income) html += '<dt>Yields</dt><dd>+' + ter.income + ' troop, +' + ter.glory + ' Glory / turn</dd>';
      html += '</dl>';
    }
    html += '<p class="ins-desc">' + TERRAIN_DESC[t.terrain] + (t.owner >= 0 && !E.supplied(s, t.owner)[i] ? ' <b style="color:#ff9aa6">This tile is cut off from its Keep: it gets no reinforcements and loses a troop each turn.</b>' : '') + '</p>';
    return html;
  };

  App.prototype.forecastHTML = function (from, to) {
    var s = this.state, t = s.tiles[to], n = this.sendCount(), f = E.forecast(s, from, to, n);
    if (f.kind === 'claim') return '<h3>Claim ' + E.tileName(s, to) + '</h3><div class="fc-card"><div class="fc-result win">March ' + n + ' troop' + (n === 1 ? '' : 's') + ' into ' + TER[t.terrain].name.toLowerCase() + '<small>' + E.tileName(s, from) + ' keeps ' + (s.tiles[from].troops - n) + '. Uses 1 order.</small></div>' +
      (TER[t.terrain].glory ? '<div class="fc-tip">Worth +' + TER[t.terrain].glory + ' Glory and +' + TER[t.terrain].income + ' reinforcement every turn while supplied.</div>' : '') + '</div>';
    if (f.kind === 'reinforce') return '<h3>Move to ' + E.tileName(s, to) + '</h3><div class="fc-card"><div class="fc-result win">Move ' + f.sent + ' troop' + (f.sent === 1 ? '' : 's') + '<small>' + E.tileName(s, to) + ' will have ' + (t.troops + f.sent) + ' (max ' + R.CAP + '). Uses 1 order.</small></div></div>';
    var atkEq = f.sent + ' sent' + (f.support ? ' + ' + f.support + ' support' : '');
    var defEq = f.troops + ' troops' + (f.terrainDef ? ' + ' + f.terrainDef + ' ' + TER[t.terrain].name.toLowerCase() : '') + (f.fortDef ? ' + ' + f.fortDef + ' fort' : '');
    var res = f.win ?
      '<div class="fc-result win">' + (f.isKeep ? 'The Keep falls — VICTORY!' : 'Captured!') + '<small>You lose ' + f.atkLoss + ' and move in with ' + f.atkLeft + '. +' + R.CAPTURE_GLORY + ' Glory' + (s.momentumUsed ? '' : ', +1 order (Momentum)') + '.</small></div>' :
      '<div class="fc-result lose">Repelled<small>All ' + f.sent + ' attackers fall; the defenders lose ' + f.defLoss + '.</small></div>';
    var tip = '';
    if (f.win && f.minToWin && f.minToWin < f.sent) tip = 'Only ' + f.minToWin + ' troop' + (f.minToWin === 1 ? ' is' : 's are') + ' needed to win; send fewer with [ / − to keep a garrison.';
    else if (!f.win && f.minToWin) tip = 'Send ' + f.minToWin + ' or more troops to win.';
    else if (!f.win) tip = 'Too strong to take from here. Bring support from adjacent tiles, or soften it first.';
    return '<h3>' + icon('sword') + ' Attack ' + E.tileName(s, to) + '</h3><div class="fc-card">' +
      '<div class="fc-row"><div><div class="lbl">Attack</div></div><div class="val" style="color:var(--p' + s.current + '-hi)">' + f.attack + '</div><div class="eq">' + atkEq + '</div></div>' +
      '<div class="fc-vs">VS</div>' +
      '<div class="fc-row"><div><div class="lbl">Defense</div></div><div class="val" style="color:var(--p' + t.owner + '-hi)">' + f.defense + '</div><div class="eq">' + defEq + '</div></div>' +
      res + (tip ? '<div class="fc-tip">' + tip + '</div>' : '') + '</div>';
  };

  // Log lines read as the acting side's own ("Captured B4."), with its color dot. The winning
  // line names the winner, so a resignation can't read as the resigning side's victory.
  App.prototype.logText = function (e) {
    var m = /^Victory: (.*)$/.exec(e.text);
    return m ? '<b>' + esc(this.name(e.player)) + ' wins:</b> ' + esc(m[1]) : esc(e.text);
  };

  App.prototype.renderLog = function () {
    var s = this.state;
    var key = s.log.length + ':' + (s.log.length ? s.log[s.log.length - 1].text : '') + ':' + s.turn;
    if (this.logShown === key) return;
    this.logShown = key;
    var self = this, items = s.log.slice(-60).reverse();
    var html = items.map(function (e, i) {
      return '<li class="p' + e.player + ' hg-p' + e.player + (i === 0 ? ' is-new' : '') + '"><span class="hg-dot" title="' + esc(self.name(e.player)) + '"></span><span class="hg-log-round">R' + e.round + '</span><span>' + self.logText(e) + '</span></li>';
    }).join('') || '<li><span class="hg-log-round"></span><span class="hg-muted">The battle begins.</span></li>';
    this.$.log.innerHTML = html;
    this.$.logDrawerList.innerHTML = html;
  };

  // ------------------------------------------------------------------ effects
  App.prototype.center = function (idx) {
    var fx = this.$.fx.getBoundingClientRect(), r = this.tileEls[idx].getBoundingClientRect();
    return { x: r.left + r.width / 2 - fx.left, y: r.top + r.height / 2 - fx.top, w: r.width };
  };

  App.prototype.fxEl = function (cls, idx, text, dx, dy) {
    var c = this.center(idx), el = doc.createElement('div');
    el.className = cls;
    if (text != null) el.textContent = text;
    el.style.left = (c.x + (dx || 0) * c.w) + 'px';
    el.style.top = (c.y + (dy || 0) * c.w) + 'px';
    this.$.fx.appendChild(el);
    return el;
  };

  App.prototype.anim = function (el, frames, ms, easing, remove) {
    if (el.animate) {
      try { el.animate(frames, { duration: ms, easing: easing || 'ease-out', fill: 'forwards' }); } catch (e) { /* ignore */ }
    }
    if (remove !== false) setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, ms + 30);
  };

  App.prototype.floatText = function (idx, text, cls, delay, dx) {
    var self = this;
    var run = function () {
      var el = self.fxEl('float-text ' + (cls || ''), idx, text, dx || 0, -0.05);
      self.anim(el, [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.1)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-190%) scale(1)', opacity: 0 }], 1100);
    };
    if (delay) setTimeout(run, delay); else run();
  };

  App.prototype.burst = function (idx, cls, scale) {
    var el = this.fxEl('burst ' + (cls || ''), idx);
    this.anim(el, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(' + (scale || 2.6) + ')', opacity: 0 }], 520);
  };

  App.prototype.sparks = function (idx) {
    for (var k = 0; k < 10; k++) {
      var el = this.fxEl('spark', idx), a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 40;
      this.anim(el, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.2)', opacity: 0 }], 450 + Math.random() * 250);
    }
  };

  App.prototype.bump = function (idx, cls, ms) {
    var el = this.tileEls[idx];
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms || 450);
  };

  App.prototype.supportLines = function (list, to, ms) {
    var self = this, b = this.center(to);
    (list || []).forEach(function (k) {
      var a = self.center(k), dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy);
      var el = doc.createElement('div');
      el.className = 'support-line';
      el.style.left = a.x + 'px'; el.style.top = a.y + 'px'; el.style.width = len + 'px';
      el.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
      self.$.fx.appendChild(el);
      self.anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], ms * 2.2);
      self.bump(k, 'pop', 400);
    });
  };

  App.prototype.flyChip = function (from, to, n, player, ms, done) {
    var a = this.center(from), b = this.center(to), el = doc.createElement('div');
    el.className = 'chip p' + player;
    el.textContent = n;
    el.style.left = a.x + 'px';
    el.style.top = a.y + 'px';
    this.$.fx.appendChild(el);
    var dx = b.x - a.x, dy = b.y - a.y;
    this.anim(el, [
      { transform: 'translate(0,0) scale(.7)', opacity: 0.6 },
      { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 18) + 'px) scale(1.15)', opacity: 1, offset: 0.5 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.9)', opacity: 1 }
    ], ms, 'cubic-bezier(.4,0,.3,1)');
    setTimeout(done, ms);
  };

  /*
   * Show the result of an action: renders the board, plays sounds and animations.
   * Calls done() when the presentation has settled.
   */
  App.prototype.present = function (events, done) {
    var self = this, ms = this.animMs(), s = this.state;
    var mv = null, k;
    for (k = 0; k < events.length; k++) if (/^(move|claim|battle)$/.test(events[k].type)) { mv = events[k]; break; }
    if (!ms) {
      this.render();
      this.soundsFor(events);
      if (done) done();
      return;
    }
    var rest = function () {
      self.soundsFor(events, mv);
      events.forEach(function (e) { self.effectFor(e); });
      if (done) self.later(done, mv ? ms * 0.5 : 0);
    };
    if (mv) {
      this.animating = true;
      // the troops leave the source tile right away; the rest updates when they arrive
      var src = this.tileParts[mv.from], left = s.tiles[mv.from].troops;
      src.num.textContent = left;
      for (var p = 0; p < 5; p++) src.pips[p].classList.toggle('on', p < left);
      this.renderPlayers();
      if (mv.type === 'battle') { this.supportLines(mv.supporters, mv.to, ms); Sound.play('attack'); }
      else Sound.play(mv.type);
      this.flyChip(mv.from, mv.to, mv.n, mv.player, ms, function () {
        self.animating = false;
        self.render();
        rest();
      });
    } else {
      this.render();
      rest();
    }
  };

  App.prototype.soundsFor = function (events, skip) {
    var played = {};
    var play = function (n) { if (!played[n]) { played[n] = true; Sound.play(n); } };
    events.forEach(function (e) {
      if (e === skip && e.type !== 'battle') return;
      switch (e.type) {
        case 'place': play('place'); break;
        case 'move': play('move'); break;
        case 'claim': play('claim'); break;
        case 'capture': play('capture'); break;
        case 'repelled': play('repelled'); break;
        case 'fortify': play('fortify'); break;
        case 'glory': play('glory'); break;
        case 'momentum': play('momentum'); break;
        case 'attrition': case 'desert': play('attrition'); break;
      }
    });
  };

  App.prototype.effectFor = function (e) {
    var s = this.state, self = this;
    switch (e.type) {
      case 'place':
        this.bump(e.idx, 'pop', 360);
        this.floatText(e.idx, '+' + e.n, 'good');
        break;
      case 'move': case 'claim':
        this.bump(e.to, 'pop', 360);
        break;
      case 'battle':
        this.burst(e.to, 'clash', 2.2);
        this.sparks(e.to);
        this.bump(e.to, 'shake', 420);
        this.floatText(e.to, e.attack + ' vs ' + e.defense, 'gold big', 0);
        if (e.defLoss) this.floatText(e.to, '−' + e.defLoss, e.player === 0 ? 'good' : 'bad', 380, 0.28);
        if (e.atkLoss) this.floatText(e.to, '−' + e.atkLoss, 'muted', 380, -0.28);
        break;
      case 'capture':
        this.burst(e.idx, 'p' + e.player, 3.2);
        setTimeout(function () { self.floatText(e.idx, 'Captured!', 'good'); }, 650);
        break;
      case 'repelled':
        setTimeout(function () { self.floatText(e.idx, 'Repelled!', 'bad'); }, 650);
        break;
      case 'fortify':
        this.bump(e.idx, 'fortifying', 520);
        this.floatText(e.idx, '+1 def', 'gold');
        break;
      case 'glory':
        if (e.idx != null) this.floatText(e.idx, '+' + e.gained + ' ★', 'gold', 900, 0);
        else {
          var sup = E.supplied(s, e.player);
          s.tiles.forEach(function (t, i) {
            if (sup[i] && TER[t.terrain].glory) self.floatText(i, '+' + TER[t.terrain].glory + ' ★', 'gold', 200);
          });
        }
        break;
      case 'momentum':
        this.toast(icon('bolt') + ' Momentum! +1 order', 'good', true);
        break;
      case 'attrition':
        this.floatText(e.idx, '−1', 'muted');
        this.bump(e.idx, 'shake', 420);
        break;
      case 'desert':
        this.burst(e.idx, '', 1.6);
        this.floatText(e.idx, 'Abandoned', 'muted');
        break;
    }
  };

  // ------------------------------------------------------------------ confetti
  App.prototype.sizeConfetti = function () {
    var c = this.$.confetti, r = this.root.getBoundingClientRect();
    c.width = r.width; c.height = r.height;
  };
  App.prototype.confetti = function (p) {
    if (this.instant || this.settings.anim === 'off') return;
    var c = this.$.confetti, ctx = c.getContext && c.getContext('2d');
    if (!ctx) return;
    c.hidden = false;
    this.sizeConfetti();
    var colors = p === 0 ? ['#3d8bff', '#8cbcff', '#f6c544', '#ffffff'] : ['#ff7a2f', '#ffb27f', '#f6c544', '#ffffff'];
    var parts = [], W = c.width, H = c.height, self = this;
    for (var i = 0; i < 180; i++) {
      parts.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, c: colors[i % colors.length] });
    }
    var start = performance.now(), token = {};
    this.confettiToken = token;
    var frame = function (now) {
      if (self.confettiToken !== token) return;
      var t = now - start;
      ctx.clearRect(0, 0, W, H);
      parts.forEach(function (q) {
        q.x += q.vx; q.y += q.vy; q.vy += 0.04; q.r += q.vr;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r);
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 3000) / 1000);
        ctx.fillStyle = q.c; ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h * Math.abs(Math.cos(q.r * 2)));
        ctx.restore();
      });
      if (t < 4000) root.requestAnimationFrame(frame); else self.stopConfetti();
    };
    root.requestAnimationFrame(frame);
  };
  App.prototype.stopConfetti = function () {
    this.confettiToken = null;
    if (this.$ && this.$.confetti) this.$.confetti.hidden = true;
  };

  // ------------------------------------------------------------------ toasts & modals
  App.prototype.toast = function (msg, kind, html) {
    var el = doc.createElement('div');
    el.className = 'hg-toast toast' + ({ error: ' hg-toast--bad', good: ' hg-toast--good', gold: ' hg-toast--gold' }[kind] || '');
    if (html) el.innerHTML = msg; else el.textContent = msg;
    var box = this.$.toasts;
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('is-out'); }, 2300);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2650);
  };

  App.prototype.openModal = function (kind, html, opts) {
    opts = opts || {};
    this.modalKind = kind;
    this.modalLocked = !!opts.locked;
    this.modalOnClose = opts.onClose || null;
    var m = this.$.modal;
    m.className = 'hg-modal modal-' + kind + (opts.wide ? ' hg-modal--wide' : opts.narrow ? ' hg-modal--narrow' : '');
    m.setAttribute('aria-label', opts.label || kind);
    m.innerHTML = html;
    this.$.modalLayer.hidden = false;
    var focus = m.querySelector('[data-autofocus]') || m.querySelector('.hg-btn--primary') || m.querySelector('button');
    if (focus && !this.instant) focus.focus();
    this.render && this.state && this.renderControls();
  };

  App.prototype.closeModal = function (silent) {
    if (!this.modalKind) return;
    var cb = this.modalOnClose;
    this.modalKind = null;
    this.modalOnClose = null;
    this.$.modalLayer.hidden = true;
    this.$.modal.innerHTML = '';
    if (cb && !silent) cb();
    if (this.state && this.screen === 'game') this.render();
  };

  App.prototype.confirm = function (title, text, okLabel, danger, onOk) {
    this.pendingConfirm = onOk;
    this.openModal('confirm', '<div class="hg-modal-head"><h2>' + esc(title) + '</h2></div><div class="hg-modal-body"><p>' + text + '</p></div>' +
      '<div class="hg-modal-foot"><button class="hg-btn hg-btn--ghost" data-act="close-modal">Cancel</button><button class="hg-btn ' + (danger ? 'hg-btn--danger' : 'hg-btn--primary') + '" data-act="confirm-ok" data-autofocus>' + esc(okLabel) + '</button></div>', { narrow: true });
  };

  App.prototype.openMenu = function () {
    var inGame = this.screen === 'game' && this.state;
    var over = inGame && this.state.phase === 'over';
    // The in-game Menu, in the order every Hatch game uses.
    var html = '<div class="hg-modal-head"><h2>Menu</h2><button class="hg-icon-btn" data-act="close-modal" aria-label="Close">' + HG.icon('close') + '</button></div><div class="hg-modal-body"><div class="hg-menu-list">' +
      '<button class="hg-btn hg-btn--primary hg-btn--lg" data-act="close-modal" data-autofocus>' + HG.icon('play') + 'Resume</button>' +
      (over ? '<button class="hg-btn hg-btn--lg" data-act="results">' + HG.icon('trophy') + 'Results</button>' : '') +
      '<button class="hg-btn" data-act="rules">' + HG.icon('book') + 'How to play</button>' +
      '<button class="hg-btn" data-act="log">' + HG.icon('log') + 'Battle log</button>' +
      '<button class="hg-btn" data-act="settings">' + HG.icon('settings') + 'Settings</button>' +
      '<button class="hg-btn" data-act="restart">' + HG.icon('refresh') + 'Restart battle</button>' +
      (!over && this.config && this.config.mode !== 'cpu' && !this.config.tutorial ? '<button class="hg-btn" data-act="resign">' + HG.icon('flag') + 'Resign</button>' : '') +
      '<button class="hg-btn hg-btn--ghost" data-act="to-title">' + HG.icon('exit') + 'Main menu' + (over ? '' : ' <span class="hg-menu-note">(your battle is saved)</span>') + '</button>' +
      '</div></div>';
    this.openModal('menu', html, { narrow: true });
  };

  App.prototype.openSettings = function () {
    var st = this.settings, back = this.modalKind === 'menu' || (this.modalKind === 'settings' && this.settingsFromMenu);
    this.settingsFromMenu = back;
    function sw(name, on, title, desc) {
      return '<div class="hg-set-row"><div class="hg-set-text"><b>' + title + '</b><span>' + desc + '</span></div><label class="hg-switch"><input type="checkbox" name="' + name + '"' + (on ? ' checked' : '') + ' aria-label="' + title + '"><span></span></label></div>';
    }
    // The shared settings first (sound, volume, speed), then Cornered's own, then the record.
    var html = '<div class="hg-modal-head"><h2>Settings</h2><button class="hg-icon-btn" data-act="close-modal" aria-label="Close">' + HG.icon('close') + '</button></div><div class="hg-modal-body">' +
      sw('sound', st.sound, 'Sound', 'Synthesized battle sounds. Key: M.') +
      '<div class="hg-set-row"><div class="hg-set-text"><b>Volume</b><span>How loud the effects are.</span></div><input class="hg-range" type="range" name="volume" min="0" max="1" step="0.05" value="' + st.volume + '" aria-label="Volume"></div>' +
      '<div class="hg-set-row"><div class="hg-set-text"><b>Animation speed</b><span>How fast troops march and the computer plays.</span></div><div class="hg-seg" role="radiogroup" aria-label="Animation speed">' +
        ['off', 'fast', 'normal', 'slow'].map(function (k) { return '<button type="button" role="radio" aria-checked="' + (st.anim === k) + '" data-act="set-anim" data-val="' + k + '" class="' + (st.anim === k ? 'on' : '') + '">' + k.charAt(0).toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div></div>' +
      sw('forecast', st.forecast, 'Battle forecasts on tiles', 'Show "attack vs defense" badges on attack targets.') +
      sw('confirmEnd', st.confirmEnd, 'Confirm ending turn early', 'Ask before ending a turn with unused orders.') +
      sw('patterns', st.patterns, 'Color-blind patterns', 'Add dots to Azure tiles and stripes to Ember tiles.') +
      sw('coords', st.coords, 'Show coordinates', 'Label empty tiles with their grid reference.') +
      '<div class="hg-set-row"><div class="hg-set-text"><b>Battle record</b><span>Clear your wins and losses against the computer.</span></div><button class="hg-btn hg-btn--ghost" data-act="reset-records">Reset</button></div>' +
      '</div><div class="hg-modal-foot"><button class="hg-btn hg-btn--primary" data-act="' + (back ? 'menu' : 'close-modal') + '">Done</button></div>';
    this.openModal('settings', html);
  };

  App.prototype.handleModalChange = function (e) {
    var t = e.target, name = t.name;
    if (!name) return;
    if (name === 'volume') { this.settings.volume = parseFloat(t.value); Sound.setVolume(this.settings.volume); if (e.type === 'change') Sound.play('place'); }
    else if (t.type === 'checkbox') this.settings[name] = t.checked;
    this.store(KEYS.settings, this.settings);
    this.applySettings();
    if (name === 'sound' && t.checked) Sound.play('select');
  };

  App.prototype.applySettings = function () {
    var st = this.settings;
    Sound.enabled = !!st.sound && this.opts.sound !== false;
    Sound.setVolume(st.volume);
    this.root.classList.toggle('no-anim', st.anim === 'off' || this.instant);
    this.root.classList.toggle('no-forecast', !st.forecast);
    this.root.classList.toggle('patterns', !!st.patterns);
    this.root.classList.toggle('show-coords', !!st.coords);
    this.$.soundBtn.innerHTML = HG.icon(st.sound ? 'sound-on' : 'sound-off');
    this.$.soundBtn.setAttribute('aria-pressed', String(!!st.sound));
    if (this.state && this.tileEls && this.screen === 'game') this.render();
  };

  /** The log drawer. On a wide screen the log is already in the right-hand column. */
  // From 1100px wide the battle log has its own column, so the drawer isn't needed there:
  // the Log button is hidden, and L or the Menu's Battle log bring that column's log to notice.
  App.prototype.isWide = function () { return root.innerWidth >= 1100; };

  App.prototype.toggleLog = function (open) {
    var want = open == null ? !this.logOpen : !!open;
    if (want && this.isWide()) {
      this.logOpen = false;
      this.$.logDrawer.classList.remove('is-open');
      var panel = this.$.log.parentNode;
      panel.classList.remove('cn-flash');
      void panel.offsetWidth;
      panel.classList.add('cn-flash');
      clearTimeout(this.flashTimer);
      this.flashTimer = setTimeout(function () { panel.classList.remove('cn-flash'); }, 1200);
      return;
    }
    this.logOpen = want;
    this.$.logDrawer.classList.toggle('is-open', this.logOpen);
    this.$.logBtn.setAttribute('aria-expanded', String(this.logOpen));
  };

  App.prototype.toggleSound = function () {
    this.settings.sound = !this.settings.sound;
    this.store(KEYS.settings, this.settings);
    this.applySettings();
    if (this.settings.sound) Sound.play('select');
    this.toast(this.settings.sound ? 'Sound on' : 'Sound off');
  };

  // ------------------------------------------------------------------ rules
  var RULE_PAGES = [
    { t: 'Overview', h: function () {
      return '<h3>Welcome to Cornered!</h3>' +
        '<p><button class="hg-btn" data-act="tutorial">' + icon('learn') + 'Prefer learning by doing? Play the Tutorial</button></p>' +
        '<p>Two armies, <b class="c0">Azure</b> and <b class="c1">Ember</b>, start in their <b>Keeps</b> near opposite corners of a 9×9 battlefield. Expand, cut off your rival’s supply lines, seize Villages and the Crown, and back them into their corner.</p>' +
        '<div class="hg-example">' + miniBoard(['a3K . v', '. . .', 'v . C']) + '<div class="hg-example-cap"><b>There are no dice.</b> Every battle is decided by simple arithmetic, and the game shows you the outcome before you commit. Victory comes from planning, not luck.</div></div>' +
        '<p><b>Two ways to win:</b></p><ul>' +
        '<li><b>Storm the enemy Keep.</b> Capture it and the game ends at once.</li>' +
        '<li><b>Earn Glory.</b> The first commander to reach the Glory target (20 in a standard game) wins.</li></ul>' +
        '<p>If the round limit is reached, the side with more Glory wins (then more tiles, then more troops).</p>';
    } },
    { t: 'Your Turn', h: function () {
      return '<h3>Your turn, step by step</h3>' +
        '<p><b>1 · Upkeep (automatic).</b> Your fortifications from last turn expire, tiles cut off from your Keep lose a troop, and you score Glory for each supplied Village (+1) and the Crown (+2).</p>' +
        '<p><b>2 · Muster.</b> Receive reinforcements and place them one at a time on your supplied tiles (no more than <b>5</b> troops on any tile).</p>' +
        '<div class="hg-formula">Reinforcements = 2 + 1 per 3 supplied tiles + 1 per Village + 1 for the Crown</div>' +
        '<div class="hg-example">' + miniBoard(['a3K+ a2+ a5', '. a1+ .']) + '<div class="hg-example-cap">Glowing tiles can take reinforcements. Click to add one; <b>Shift-click</b> to fill a tile. Not sure? <b>Auto-place</b> lets your advisor decide.</div></div>' +
        '<p><b>3 · Orders.</b> Issue up to <b>3 orders</b>: move, claim, attack or fortify. Then end your turn.</p>' +
        '<p style="color:var(--muted)">To balance the opening, the player who moves first has only 2 orders on their very first turn, and the second player gets +1 reinforcement on theirs.</p>';
    } },
    { t: 'Orders', h: function () {
      return '<h3>Orders</h3><p>Select one of your tiles with at least 2 troops, then click an adjacent tile (up, down, left or right). At least 1 troop always stays behind. Use <b>−/+</b> (or <kbd class="hg-kbd">[</kbd> <kbd class="hg-kbd">]</kbd>) to choose how many to send; by default it’s all but one.</p>' +
        '<div class="hg-example">' + miniBoard(['. ~ .', '~ a4@ ~', '. a2 .']) + '<div class="hg-example-cap"><b>Move or Claim.</b> March into an empty tile to claim it, or into your own tile to combine forces (up to 5).</div></div>' +
        '<div class="hg-example">' + miniBoard(['a4@ b2>']) + '<div class="hg-example-cap"><b>Attack.</b> March into an enemy tile to fight for it. The badge on the target shows <b>attack vs defense</b>, green if you will win.</div></div>' +
        '<div class="hg-example">' + miniBoard(['a3* b5']) + '<div class="hg-example-cap"><b>Fortify.</b> Spend an order to give any of your tiles <b class="gold">+1 defense</b> until the start of your next turn.</div></div>' +
        '<p><b>' + icon('bolt') + ' Momentum:</b> the first time you capture an <i>enemy</i> tile each turn, you get that order back.</p>';
    } },
    { t: 'Combat', h: function () {
      return '<h3>Combat — no dice</h3>' +
        '<div class="hg-formula">Attack  = troops sent + support<br>Defense = troops + terrain (Hill +1, Keep +2) + fortified (+1)</div>' +
        '<p><b>Support:</b> each of your <i>other</i> tiles touching the target adds <b>half its troops</b> (rounded down). Surround a tile before you strike it!</p>' +
        '<p>If <b>Attack is greater than Defense</b>, you win; ties go to the defender. The loser’s troops are wiped out, and the winner loses <b>half as many troops as the loser had</b> (rounded down), always keeping at least 1. A winning attacker moves in and earns <b class="gold">+1 Glory</b>.</p>' +
        '<div class="hg-example">' + miniBoard(['. a4s .', 'a5@ b3h> .', '. a1 .']) + '<div class="hg-example-cap">Azure sends 4 from the left. The 4-stack above adds <b>2 support</b>; the lone troop below adds nothing.<br><b>Attack 4 + 2 = 6</b> vs <b>Defense 3 + 1 (hill) = 4</b>: captured! Azure loses 1 (half of 3) and moves in with 3.</div></div>' +
        '<p>A failed attack isn’t wasted: the defenders still lose half as many troops as you sent. Use it to soften a fortress before the decisive blow.</p>';
    } },
    { t: 'Supply', h: function () {
      return '<h3>Supply lines</h3><p>A tile is <b>supplied</b> if it connects to your Keep through a chain of your own tiles (no diagonals). Only supplied tiles:</p>' +
        '<ul><li>count towards reinforcements, Villages and the Crown,</li><li>score Glory,</li><li>can receive new troops during Muster.</li></ul>' +
        '<div class="hg-example">' + miniBoard(['a4K a3 b3 a3! a2v!']) + '<div class="hg-example-cap">Ember’s tile splits the Azure line. The two tiles on the right are <b>cut off</b>: the Village yields nothing, and each loses <b>1 troop</b> at the start of every Azure turn until supply is restored. A cut-off tile with 1 troop is abandoned.</div></div>' +
        '<p><b>Tip:</b> cutting an enemy line is often worth more than taking a tile. A cornered army starves.</p>';
    } },
    { t: 'Terrain & Glory', h: function () {
      var rows = [
        ['.', 'Plains', 'No effect.'],
        ['h', 'Hill', '+1 defense.'],
        ['v', 'Village', '+1 reinforcement and <b class="gold">+1 Glory</b> per turn while supplied.'],
        ['C', 'Crown', '+1 reinforcement and <b class="gold">+2 Glory</b> per turn while supplied. Usually at the center.'],
        ['a3K', 'Keep', '+2 defense. The source of your supply. If it falls, you lose.'],
        ['#', 'Mountain', 'Impassable.']
      ];
      return '<h3>Terrain & Glory</h3><table class="terrain-table">' + rows.map(function (r) {
        return '<tr><td>' + miniBoard([r[0]]) + '</td><td><b>' + r[1] + '</b></td><td>' + r[2] + '</td></tr>';
      }).join('') + '</table>' +
        '<p style="margin-top:14px"><b class="gold">' + icon('star') + ' Glory</b> is scored at the start of your turn from supplied Villages and the Crown, plus <b>+1</b> for every enemy tile you capture. Both glory bars show a striped preview of what each side will score next turn.</p>';
    } },
    { t: 'Controls', h: function () {
      return '<h3>Controls</h3><div class="hg-keys">' +
        '<span>Click</span><span>Place a reinforcement · select a tile · move / attack</span>' +
        '<span>Shift + click</span><span>Fill a tile with reinforcements</span>' +
        '<span>Right-click / <kbd class="hg-kbd">Esc</kbd></span><span>Cancel selection, close the log, or open the menu</span>' +
        '<kbd class="hg-kbd">[</kbd><span>Send fewer troops (or <kbd class="hg-kbd">−</kbd>)</span>' +
        '<kbd class="hg-kbd">]</kbd><span>Send more troops (or <kbd class="hg-kbd">+</kbd>)</span>' +
        '<kbd class="hg-kbd">F</kbd><span>Fortify the selected tile</span>' +
        '<kbd class="hg-kbd">A</kbd><span>Auto-place reinforcements</span>' +
        '<kbd class="hg-kbd">D</kbd><span>Done placing (skip remaining reinforcements)</span>' +
        '<kbd class="hg-kbd">Z</kbd><span>Undo (any action this turn; combat has no luck, so nothing is hidden)</span>' +
        '<kbd class="hg-kbd">E</kbd><span>End turn</span>' +
        '<kbd class="hg-kbd">L</kbd><span>Battle log (on a narrow screen)</span>' +
        '<kbd class="hg-kbd">M</kbd><span>Sound on or off</span>' +
        '<kbd class="hg-kbd">?</kbd><span>How to play</span>' +
        '<span>Arrow keys</span><span>Move around the board; <kbd class="hg-kbd">Enter</kbd> acts on a tile</span>' +
        '</div><p style="margin-top:14px;color:var(--muted)">Your battle is saved automatically. Close the page and pick it up later with <b>Continue</b> on the title screen.</p>';
    } },
    { t: 'Strategy', h: function () {
      return '<h3>Field notes</h3><ul>' +
        '<li><b>Expand early.</b> Every 3 supplied tiles is another reinforcement each turn, and Villages pay twice: troops and Glory.</li>' +
        '<li><b>Mass before you strike.</b> Support counts half of each adjacent stack, so three tiles around a target beat one big stack.</li>' +
        '<li><b>Mind your lines.</b> A long, thin snake of 1-troop tiles is easy to cut, and everything beyond the cut starves.</li>' +
        '<li><b>Use Momentum.</b> Lead with an attack you know you’ll win to gain a fourth order.</li>' +
        '<li><b>Fortify chokepoints,</b> especially hills next to your Keep, when the enemy masses nearby.</li>' +
        '<li><b>Watch the Glory bars.</b> If your rival is about to cross the line, take a Village or cut its supply before they score again.</li>' +
        '<li><b>Soften fortresses.</b> A failed attack with 4 still kills 2 defenders. Then the next attack can break through.</li></ul>';
    } }
  ];

  App.prototype.openRules = function (page) {
    if (page != null) this.rulesPage = page;
    var p = this.rulesPage;
    var nav = RULE_PAGES.map(function (r, i) { return '<button type="button" data-act="rules-page" data-val="' + i + '" class="' + (i === p ? 'on' : '') + '"' + (i === p ? ' aria-current="page"' : '') + '><span class="hg-rules-num">' + (i + 1) + '</span>' + r.t + '</button>'; }).join('');
    var html = '<div class="hg-modal-head"><h2>How to play</h2><button class="hg-icon-btn" data-act="close-modal" aria-label="Close">' + HG.icon('close') + '</button></div>' +
      '<div class="hg-modal-body" style="padding:0"><div class="hg-rules"><nav class="hg-rules-nav">' + nav + '</nav><div class="hg-rules-page hg-prose">' + RULE_PAGES[p].h() + '</div></div></div>' +
      '<div class="hg-modal-foot"><button class="hg-btn hg-btn--ghost" data-act="rules-page" data-val="' + (p - 1) + '"' + (p === 0 ? ' disabled' : '') + '>Back</button><span class="hg-spacer"></span>' +
      (p < RULE_PAGES.length - 1 ? '<button class="hg-btn hg-btn--primary" data-act="rules-page" data-val="' + (p + 1) + '">Next</button>' : '<button class="hg-btn hg-btn--primary" data-act="close-modal">Got it!</button>') + '</div>';
    this.openModal('rules', html, { wide: true, label: 'How to play' });
  };

  // ------------------------------------------------------------------ input
  App.prototype.handleClick = function (e) {
    var tile = e.target.closest('.board .tile');
    if (tile && this.$.board.contains(tile)) { this.tileClick(+tile.getAttribute('data-idx'), e.shiftKey); return; }
    var btn = e.target.closest('[data-act]');
    if (!btn || btn.disabled) return;
    var act = btn.getAttribute('data-act'), val = btn.getAttribute('data-val');
    if (act !== 'setup' && act !== 'rules-page' && act !== 'send-inc' && act !== 'send-dec') Sound.play('click');
    if (act.indexOf('tut-') === 0) { if (this.tutorialAct) this.tutorialAct(act); return; }
    switch (act) {
      case 'new-game': this.showScreen('setup'); break;
      case 'log': this.closeModal(true); this.toggleLog(); break;
      case 'continue': this.continueGame(); break;
      case 'to-title': this.quitToTitle(); break;
      case 'setup': Sound.play('select'); this.setupChange(btn.getAttribute('data-key'), val); break;
      case 'reroll': this.setup.seed = 1 + Math.floor(Math.random() * 99999); this.store(KEYS.setup, this.setup); this.renderSetup(); break;
      case 'start': this.startGame(this.configFromSetup()); break;
      case 'rules': this.openRules(); break;
      case 'rules-page': Sound.play('click'); this.openRules(+val); break;
      case 'settings': this.openSettings(); break;
      case 'set-anim': this.settings.anim = val; this.store(KEYS.settings, this.settings); this.applySettings(); this.openSettings(); break;
      case 'reset-records': this.storage.removeItem(KEYS.records); this.toast('Battle record cleared.'); this.renderTitle(); break;
      case 'menu': this.openMenu(); break;
      case 'close-modal': this.closeModal(); break;
      case 'confirm-ok': var cb = this.pendingConfirm; this.pendingConfirm = null; this.closeModal(true); if (cb) cb(); break;
      case 'toggle-sound': this.toggleSound(); break;
      case 'restart': this.restart(); break;
      case 'resign': this.resign(); break;
      case 'results': this.showGameOver(); break;
      case 'rematch': this.startGame(this.config); break;
      case 'tutorial': this.closeModal(true); if (this.startTutorial) this.startTutorial(); break;
      case 'new-same-mode': this.closeModal(true); this.setup.mode = this.config.mode; this.showScreen('setup'); break;
      case 'chart':
        this.chartKey = val;
        var holder = this.$.modal.querySelector('[data-ref-chart]');
        if (holder) holder.innerHTML = this.chartSVG(val);
        Array.prototype.forEach.call(this.$.modal.querySelectorAll('[data-act="chart"]'), function (b) { b.classList.toggle('on', b === btn); });
        break;
      case 'send-inc': this.adjustSend(1); break;
      case 'send-dec': this.adjustSend(-1); break;
      case 'auto': this.autoPlace(); break;
      case 'done-muster': this.doneMuster(); break;
      case 'fortify': this.fortifySelected(); break;
      case 'undo': this.undo(); break;
      case 'end': this.endTurn(); break;
    }
  };

  App.prototype.handleKey = function (e) {
    if (!this.root.isConnected) return;
    var tag = (e.target && e.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    var k = e.key;
    if (this.modalKind) {
      if (k === 'Escape' && !this.modalLocked) { e.preventDefault(); this.closeModal(); }
      else if (this.modalKind === 'rules' && (k === 'ArrowRight' || k === 'ArrowLeft')) {
        var np = this.rulesPage + (k === 'ArrowRight' ? 1 : -1);
        if (np >= 0 && np < RULE_PAGES.length) this.openRules(np);
      }
      return;
    }
    if (k === 'm' || k === 'M') { this.toggleSound(); return; }
    // ? is How to play in every Hatch game; H still works here, as it always has.
    if (k === 'h' || k === 'H' || k === '?') { this.openRules(); return; }
    if (this.screen !== 'game' || !this.state) {
      if (k === 'Escape' && this.screen === 'setup') this.quitToTitle();
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z' || k === 'Z') { e.preventDefault(); this.undo(); }
      return;
    }
    switch (k) {
      case 'Escape':
        // Close the log (where it covers the board), then clear the selection, then open the menu.
        if (this.logOpen && !this.isWide()) this.toggleLog(false);
        else if (this.selected != null) this.deselect(); else this.openMenu();
        break;
      case 'l': case 'L': this.toggleLog(); break;
      case 'e': case 'E': this.endTurn(); break;
      case 'z': case 'Z': case 'Backspace': this.undo(); break;
      case 'f': case 'F': this.fortifySelected(); break;
      case 'a': case 'A': this.autoPlace(); break;
      case 'd': case 'D': this.doneMuster(); break;
      case '[': case '-': case '_': this.adjustSend(-1); break;
      case ']': case '+': case '=': this.adjustSend(1); break;
      default: return;
    }
    e.preventDefault();
  };

  App.prototype.handleBoardKey = function (e) {
    var t = e.target.closest('.tile');
    if (!t) return;
    var idx = +t.getAttribute('data-idx'), size = this.state.size, n = null;
    if (e.key === 'ArrowUp' && idx >= size) n = idx - size;
    if (e.key === 'ArrowDown' && idx < size * (size - 1)) n = idx + size;
    if (e.key === 'ArrowLeft' && idx % size) n = idx - 1;
    if (e.key === 'ArrowRight' && idx % size < size - 1) n = idx + 1;
    if (n == null) return;
    e.preventDefault();
    t.setAttribute('tabindex', '-1');
    var el = this.tileEls[n];
    el.setAttribute('tabindex', '0');
    el.focus();
    this.hover = n;
    this.renderHover();
  };

  // ------------------------------------------------------------------ public
  var Api = {
    App: App,
    miniBoard: miniBoard,
    KEYS: KEYS,
    LENGTHS: LENGTHS,
    memoryStorage: memoryStorage,
    mount: function (el, opts) { return new App(el, opts); }
  };
  root.Cornered.App = Api;
})(window);
