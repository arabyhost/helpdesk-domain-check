/* The panel beside a Crisp conversation. Addresses are looked for in what Crisp shows the agent; only the domain is used. */
(function () {
  'use strict';
  var asked = new URLSearchParams(location.search), short = (asked.get('locale') || asked.get('demo') || navigator.language || 'en').slice(0, 2).toLowerCase();
  var demo = asked.has('demo'), found = [], shown = null, begun = false;
  if (!demo) { history.replaceState(null, '', location.pathname); } // the identifiers that Crisp adds to the address are not needed
  function add(text) { Names(text, found); }

  function gather(data) {
    var c = data && data.data || data || {}, meta = c.meta || {}, own = meta.data || {}, more = c.contact_data || {};
    add(meta.email || '');
    [own, more.data || more].forEach(function (box) { Object.keys(box).forEach(function (key) { if (typeof box[key] === 'string') { add(box[key]); } }); });
    (Array.isArray(c.messages) ? c.messages : []).slice(-60).reverse().forEach(function (m) {
      if (m && m.type === 'text' && m.from === 'user' && typeof m.content === 'string') { add(m.content.slice(0, 1500)); }
    });
    if (shown === null) { shown = found[0] || ''; } // what the panel looks up by itself; the rest is offered
    return { email: shown || meta.email || '', others: found.filter(function (n) { return n !== shown; }).slice(0, 4) };
  }

  function frame() { return !demo && window.$crisp && $crisp.widgetId !== null; }

  window.Desk = {
    locale: ['ar', 'fr'].indexOf(short) >= 0 ? short : 'en',
    ready: function () {
      var strings = STRINGS[window.Desk.locale];
      if (demo) { return Promise.resolve({ strings: strings, email: asked.get('name') || '', others: [] }); }
      return new Promise(function (go) {
        var tries = 0;
        function begin() {
          if (begun) { return; }
          begun = true;
          $crisp.onDataAcquired = function (what) {
            if (what !== 'conversation') { return; }
            var got = gather($crisp.data.conversation);
            go({ strings: strings, email: got.email, others: got.others });
            if (window.Desk.onOthers) { window.Desk.onOthers(got.others); }
          };
          $crisp.acquireData('conversation');
          setInterval(function () { if (!document.hidden) { $crisp.acquireData('conversation'); } }, 8000); // new messages
        }
        window.CRISP_READY_TRIGGER = begin;
        var wait = setInterval(function () {
          if (frame()) { clearInterval(wait); begin(); }
          else if (++tries > 40) { clearInterval(wait); go({ strings: strings, email: '', others: [] }); } // opened outside Crisp: the box still works
        }, 250);
      });
    },
    fit: function () {
      requestAnimationFrame(function () {
        var height = Math.ceil(document.getElementById('app').getBoundingClientRect().height);
        if (frame()) { $crisp.setHeight(height); } else if (demo) { parent.postMessage({ height: height }, location.origin); }
      });
    }
  };
})();
