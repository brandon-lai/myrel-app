// The main picture leans a little toward the pointer, like the cards in the app.
(function () {
  'use strict';

  var stage = document.querySelector('.stage');
  var allowed = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

  function lean(up, side) {
    stage.style.setProperty('--lean', up.toFixed(2) + 'deg');
    stage.style.setProperty('--turn', side.toFixed(2) + 'deg');
  }

  document.querySelector('.first').addEventListener('pointermove', function (event) {
    if (!allowed.matches) return;
    var box = stage.getBoundingClientRect();
    var x = (event.clientX - box.left - box.width / 2) / innerWidth;
    var y = (event.clientY - box.top - box.height / 2) / innerHeight;
    lean(-y * 6, x * 8);
  });

  document.querySelector('.first').addEventListener('pointerleave', function () { lean(0, 0); });
})();
