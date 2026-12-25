// The light and dark switch. It runs before the page is drawn, so a remembered theme is there from the start.
(function () {
  'use strict';

  var KEY = 'myrel-theme';
  var BARS = { light: '#f3f3f8', dark: '#0c0e13' };
  var root = document.documentElement;
  var device = window.matchMedia('(prefers-color-scheme: dark)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pick = remembered();
  var button;
  var flood;
  var held = null;
  var pressed = -Infinity;

  function remembered() {
    try {
      var saved = localStorage.getItem(KEY);
      return saved === 'light' || saved === 'dark' ? saved : null;
    } catch (error) {
      return null;
    }
  }

  function remember(theme) {
    try {
      localStorage.setItem(KEY, theme);
    } catch (error) {
      // Private windows can refuse. The pick then lasts as long as the page.
    }
  }

  function current() {
    return pick || (device.matches ? 'dark' : 'light');
  }

  function show() {
    if (pick) root.setAttribute('data-theme', pick);
    else root.removeAttribute('data-theme');
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (bar) {
      bar.content = BARS[pick || (bar.media.indexOf('dark') > 0 ? 'dark' : 'light')];
    });
    label();
  }

  function label() {
    if (button) button.setAttribute('aria-label', current() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function flip() {
    pick = current() === 'dark' ? 'light' : 'dark';
    remember(pick);
    label();
    if (flood) flood.turn();
    else if (document.startViewTransition && !still.matches) pour();
    else show();
  }

  function onSwitch(event) {
    var box = button.getBoundingClientRect();
    return event.isPrimary && event.button === 0 &&
      event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
  }

  // While the flood runs, browsers send presses to the page instead of the switch, and drop some clicks.
  // So count a press where the pointer lands and lifts. A click without one comes from a keyboard or a screen reader.
  function down(event) {
    held = button && onSwitch(event) ? event.pointerId : null;
  }

  function up(event) {
    if (held !== event.pointerId || !onSwitch(event)) return;
    held = null;
    pressed = event.timeStamp;
    flip();
  }

  function click(event) {
    var counted = event.detail > 0 && event.timeStamp - pressed < 1000;
    pressed = -Infinity;
    if (!counted) flip();
  }

  // The new theme grows out of the middle of the switch as a circle. Another click makes it flow back.
  function pour() {
    var box = button.getBoundingClientRect();
    var x = box.left + box.width / 2;
    var y = box.top + box.height / 2;
    var reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var poured = pick;
    var circle;

    flood = {
      turn: function () {
        if (circle) circle.reverse();
      }
    };

    var transition = document.startViewTransition(function () {
      show();
      poured = pick;
      return picturesReadySoon();
    });

    transition.ready.then(function () {
      circle = root.animate(
        { clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + reach + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 700, easing: 'cubic-bezier(.35, .05, .5, 1)', fill: 'both', pseudoElement: '::view-transition-new(root)' }
      );
      if (pick !== poured) circle.reverse();
      circle.onfinish = function () {
        if (pick !== poured) show();
      };
    }).catch(show);

    transition.finished.finally(function () {
      if (circle) circle.cancel();
      flood = null;
      show();
    });
  }

  function onScreen(picture) {
    var box = picture.getBoundingClientRect();
    return box.width > 0 && box.bottom > 0 && box.top < innerHeight;
  }

  function picturesReady() {
    return Promise.all(Array.from(document.images).filter(onScreen).map(function (picture) {
      return picture.decode().catch(function () {});
    }));
  }

  // Waits a moment for the new theme's pictures, so they change together with everything else.
  function picturesReadySoon() {
    return Promise.race([picturesReady(), new Promise(function (done) { setTimeout(done, 400); })]);
  }

  root.classList.add('js');
  show();

  device.addEventListener('change', show);
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', function () { held = null; }, true);
  window.addEventListener('storage', function () { pick = remembered(); show(); });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) { pick = remembered() || pick; show(); }
  });

  document.addEventListener('DOMContentLoaded', function () {
    button = document.querySelector('.switch');
    button.addEventListener('click', click);
    label();
  });

  // Once the pictures on screen are there, fetch the rest, so the other theme is ready before anyone asks for it.
  window.addEventListener('load', function () {
    picturesReady().then(function () {
      document.querySelectorAll('img[loading="lazy"]').forEach(function (picture) { picture.loading = 'eager'; });
    });
  });
})();
