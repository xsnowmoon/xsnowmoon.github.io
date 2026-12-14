(function () {
  'use strict';
  

  var RIBBON_KEY = 'pychecker_ribbon';
  var NAMES = ['gen', 'edit', 'run', 'api', 'pysample'];
  
  function loadOpen() {
    try {
      var v = localStorage.getItem(RIBBON_KEY);
      return NAMES.indexOf(v) >= 0 ? v : '';
    } catch (e) { return ''; }
  }
  
  function saveOpen(name) {
    try { localStorage.setItem(RIBBON_KEY, name); } catch (e) {}
  }
  var openName = loadOpen();
  var heads = {};
  document.querySelectorAll('[data-panel-head]').forEach(function (head) {
    heads[head.getAttribute('data-panel-head')] = head;
  });
  
  function apply() {
    NAMES.forEach(function (name) {
      var body = document.getElementById('panelBody-' + name);
      var head = heads[name];
      var open = (name === openName);
      if (body) body.style.display = open ? '' : 'none';
      if (head) {
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
        head.classList.toggle('active', open);
      }
    });
  }
  apply();
  NAMES.forEach(function (name) {
    var head = heads[name];
    if (!head) return;
    head.addEventListener('click', function () {
      
      openName = (openName === name) ? '' : name;
      apply();
      saveOpen(openName);
    });
  });
})();
