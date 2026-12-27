/* The panel beside a Crisp conversation. Addresses are looked for in what Crisp shows the agent; only the domain is used. */
(function () {
  'use strict';
  var asked = new URLSearchParams(location.search), short = (asked.get('locale') || asked.get('demo') || navigator.language || 'en').slice(0, 2).toLowerCase();
  var demo = asked.has('demo'), found = [], shown = null, begun = false;
  if (!demo) { history.replaceState(null, '', location.pathname); } // the identifiers that Crisp adds to the address are not needed
  // sites that people name without meaning a site of their own
  var KNOWN = /(^|\.)(google|facebook|fb|instagram|whatsapp|wa|youtube|youtu|twitter|x|t|tiktok|linkedin|snapchat|telegram|shopify|myshopify|wordpress|wix|paypal|stripe|apple|microsoft|amazon|github|crisp|bit|gmail|yahoo|hotmail|outlook|prnt|imgur)\.(com|net|org|me|co|be|gl|ly|chat|sc)(\.\w\w)?$/;
  var DOMAIN = /(?:^|[\s("'<,;:\/@])((?:[a-z0-9\u0621-\u064a](?:[a-z0-9\u0621-\u064a-]*[a-z0-9\u0621-\u064a])?\.)+[a-z]{2,24})(?=$|[\s)"'>,;:!?\/.\u060c\u061b\u061f])/gi;
  var FILE = /\.(png|jpe?g|gif|webp|svg|pdf|docx?|xlsx?|zip|rar|html?|php|js|css|txt|csv|mp[34]|mov|exe|apk)$/i;

  function add(text) {
    var m;
    DOMAIN.lastIndex = 0;
    while ((m = DOMAIN.exec(String(text)))) {
      var name = Facts.clean(m[1]).replace(/^www\./, '');
      if (name && !FILE.test(name) && !KNOWN.test(name) && !Facts.isPublicMail(name) && found.indexOf(name) < 0) { found.push(name); }
      DOMAIN.lastIndex -= 1; // the space between two names belongs to both
    }
  }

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
