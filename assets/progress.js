/**
 * site-v2 S22: article reading progress.
 * Exposes window.CSProgress.mount(id) and window.CSProgress.recent().
 * Persists position in localStorage. Zero dependencies.
 */
(function (global) {
  'use strict';

  var STORAGE_PREFIX = 'cs-progress:v1:';
  var RECENT_KEY = STORAGE_PREFIX + 'recent';
  var POS_PREFIX = STORAGE_PREFIX + 'pos:';
  var MAX_RECENT = 400;
  var SAVE_WAIT_MS = 120;

  var active = {
    id: null,
    onScroll: null,
    onHash: null,
    onHide: null,
    timer: null
  };

  function storage() {
    try {
      if (global.localStorage) return global.localStorage;
    } catch (err) {
      return null;
    }
    if (typeof localStorage !== 'undefined') return localStorage;
    return null;
  }

  function readJson(key, fallback) {
    var store = storage();
    if (!store) return fallback;
    try {
      var raw = store.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    var store = storage();
    if (!store) return;
    try {
      store.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Ignore quota or privacy-mode failures.
    }
  }

  function win() {
    if (global.window) return global.window;
    if (typeof window !== 'undefined') return window;
    return global;
  }

  function doc() {
    var w = win();
    if (w.document) return w.document;
    if (typeof document !== 'undefined') return document;
    return null;
  }

  function now() {
    return Date.now();
  }

  function clampPercent(value) {
    var n = Number(value);
    if (!isFinite(n)) return 0;
    if (n < 0) return 0;
    if (n > 100) return 100;
    return Math.round(n);
  }

  function currentScrollY() {
    var w = win();
    if (typeof w.scrollY === 'number') return w.scrollY;
    if (typeof w.pageYOffset === 'number') return w.pageYOffset;
    var d = doc();
    if (d && d.documentElement && typeof d.documentElement.scrollTop === 'number') {
      return d.documentElement.scrollTop;
    }
    return 0;
  }

  function maxScrollY() {
    var w = win();
    var d = doc();
    var scrollHeight = 0;
    var clientHeight = 0;
    if (d && d.documentElement) {
      scrollHeight = d.documentElement.scrollHeight || 0;
      clientHeight = d.documentElement.clientHeight || 0;
    }
    if (d && d.body && d.body.scrollHeight > scrollHeight) {
      scrollHeight = d.body.scrollHeight;
    }
    if (!clientHeight && typeof w.innerHeight === 'number') clientHeight = w.innerHeight;
    var max = scrollHeight - clientHeight;
    return max > 0 ? max : 0;
  }

  function currentPercent() {
    var max = maxScrollY();
    if (max <= 0) return 100;
    return clampPercent((currentScrollY() / max) * 100);
  }

  function posKey(id) {
    return POS_PREFIX + String(id);
  }

  function readPosition(id) {
    var saved = readJson(posKey(id), null);
    if (!saved || typeof saved !== 'object') return null;
    return {
      id: String(id),
      scrollY: Math.max(0, Number(saved.scrollY) || 0),
      percent: clampPercent(saved.percent),
      time: Number(saved.time) || 0
    };
  }

  function readRecent() {
    var list = readJson(RECENT_KEY, null) ?? readJson('cs-positions', []);
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || item.id == null) continue;
      out.push({
        id: String(item.id),
        percent: clampPercent(item.percent),
        time: Number(item.time) || 0
      });
    }
    out.sort(function (a, b) {
      return b.time - a.time;
    });
    return out;
  }

  function writeRecent(entry) {
    var list = readRecent().filter(function (item) {
      return item.id !== entry.id;
    });
    list.unshift({
      id: entry.id,
      percent: clampPercent(entry.percent),
      time: entry.time
    });
    if (list.length > MAX_RECENT) list = list.slice(0, MAX_RECENT);
    writeJson(RECENT_KEY, list);
  }

  function saveProgress(id) {
    if (id == null || id === '') return;
    var entry = {
      id: String(id),
      scrollY: currentScrollY(),
      percent: currentPercent(),
      time: now()
    };
    writeJson(posKey(id), entry);
    writeRecent(entry);
  }

  function scheduleSave(id) {
    var w = win();
    if (active.timer) {
      if (typeof w.clearTimeout === 'function') w.clearTimeout(active.timer);
      else clearTimeout(active.timer);
    }
    var setTimer = typeof w.setTimeout === 'function' ? w.setTimeout.bind(w) : setTimeout;
    active.timer = setTimer(function () {
      active.timer = null;
      saveProgress(id);
    }, SAVE_WAIT_MS);
  }

  function scrollToY(y) {
    var w = win();
    var top = Math.max(0, Number(y) || 0);
    if (typeof w.scrollTo === 'function') {
      w.scrollTo(0, top);
    } else {
      w.scrollY = top;
    }
  }

  function hashId() {
    var w = win();
    var hash = w.location && w.location.hash ? String(w.location.hash) : '';
    if (!hash || hash === '#') return '';
    var raw = hash.charAt(0) === '#' ? hash.slice(1) : hash;
    try {
      return decodeURIComponent(raw);
    } catch (err) {
      return raw;
    }
  }

  function scrollToAnchor() {
    var id = hashId();
    if (!id) return false;
    var d = doc();
    if (!d || typeof d.getElementById !== 'function') return false;
    var el = d.getElementById(id);
    if (!el) return false;
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView();
    } else if (typeof el.offsetTop === 'number') {
      scrollToY(el.offsetTop);
    }
    return true;
  }

  function restorePosition(id) {
    if (scrollToAnchor()) return;
    var saved = readPosition(id);
    if (saved) return scrollToY(saved.scrollY);
    const legacy = readRecent().find(item => item.id === id);
    if (legacy && legacy.percent < 99) scrollToY(maxScrollY() * legacy.percent / 100);
  }

  function unmount() {
    var w = win();
    if (active.timer) {
      if (typeof w.clearTimeout === 'function') w.clearTimeout(active.timer);
      else clearTimeout(active.timer);
      active.timer = null;
      if (active.id) saveProgress(active.id);
    }
    if (active.onScroll && typeof w.removeEventListener === 'function') {
      w.removeEventListener('scroll', active.onScroll);
    }
    if (active.onHash && typeof w.removeEventListener === 'function') {
      w.removeEventListener('hashchange', active.onHash);
    }
    if (active.onHide && typeof w.removeEventListener === 'function') {
      w.removeEventListener('pagehide', active.onHide);
    }
    active.id = null;
    active.onScroll = null;
    active.onHash = null;
    active.onHide = null;
  }

  function afterLayout(fn) {
    var w = win();
    if (typeof w.requestAnimationFrame === 'function') {
      w.requestAnimationFrame(function () {
        fn();
      });
    } else {
      fn();
    }
  }

  function mount(id) {
    if (id == null || id === '') return;
    unmount();
    var articleId = String(id);
    var w = win();
    active.id = articleId;

    afterLayout(function () {
      if (active.id !== articleId) return;
      restorePosition(articleId);
      saveProgress(articleId);
    });

    active.onScroll = function () {
      scheduleSave(articleId);
    };
    active.onHash = function () {
      scrollToAnchor();
      saveProgress(articleId);
    };
    active.onHide = function () {
      saveProgress(articleId);
    };

    if (typeof w.addEventListener === 'function') {
      w.addEventListener('scroll', active.onScroll);
      w.addEventListener('hashchange', active.onHash);
      w.addEventListener('pagehide', active.onHide);
    }
  }

  function recent() {
    return readRecent();
  }

  var REVIEW_KEY = 'cs-review:v1';
  var WRONG_KEY = 'cs-wrong:v1';
  var DAY = 86400000;

  function readList(key) {
    var list = readJson(key, []);
    return Array.isArray(list) ? list.filter(function (item) { return item && item.id; }) : [];
  }

  function reviews() {
    return readList(REVIEW_KEY).sort(function (a, b) { return (a.due || 0) - (b.due || 0); });
  }

  function wrongs() {
    return readList(WRONG_KEY).sort(function (a, b) { return (b.time || 0) - (a.time || 0); });
  }

  function has(list, id) {
    id = String(id);
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === id) return true;
    return false;
  }

  function toggleReview(id) {
    id = String(id);
    var list = reviews();
    if (has(list, id)) list = list.filter(function (item) { return String(item.id) !== id; });
    else list.push({ id: id, due: now(), added: now(), step: 0 });
    writeJson(REVIEW_KEY, list);
    return has(list, id);
  }

  function markReviewed(id) {
    id = String(id);
    var gaps = [1, 3, 7, 14];
    var list = reviews().map(function (item) {
      if (String(item.id) !== id) return item;
      var step = Number(item.step) || 0;
      var wait = gaps[Math.min(step, gaps.length - 1)];
      return { id: id, due: now() + wait * DAY, added: item.added || now(), step: step + 1 };
    });
    writeJson(REVIEW_KEY, list);
  }

  function toggleWrong(id) {
    id = String(id);
    var list = wrongs();
    if (has(list, id)) list = list.filter(function (item) { return String(item.id) !== id; });
    else list.unshift({ id: id, time: now() });
    writeJson(WRONG_KEY, list);
    return has(list, id);
  }

  var CSProgress = {
    mount: mount,
    recent: recent,
    reviews: reviews,
    wrongs: wrongs,
    toggleReview: toggleReview,
    markReviewed: markReviewed,
    toggleWrong: toggleWrong,
    inReview: function (id) { return has(reviews(), id); },
    inWrong: function (id) { return has(wrongs(), id); }
  };

  global.CSProgress = CSProgress;
  if (global.window) global.window.CSProgress = CSProgress;
  if (typeof window !== 'undefined') window.CSProgress = CSProgress;
})(typeof globalThis !== 'undefined' ? globalThis : this);
