/* The panel in Missive's sidebar. Names are looked for in the open conversation, inside the browser; only the domain is used. */
(function () {
  'use strict';
  var asked = new URLSearchParams(location.search), short = (asked.get('demo') || asked.get('lang') || navigator.language || 'en').slice(0, 2).toLowerCase();
  var demo = asked.has('demo'), own = [], turn = 0, open = '', begun = false;

  function late(ms, value) { return new Promise(function (go) { setTimeout(go, ms, value); }); }
  function part(address) { return String(address || '').toLowerCase().split('@')[1] || ''; }
  function ours(address) { address = String(address || '').toLowerCase(); return own.indexOf(address) >= 0 || own.indexOf(part(address)) >= 0; }
  function words(html) {
    return new DOMParser().parseFromString(String(html || '').replace(/<(br|\/p|\/div|\/li|\/td)\b[^>]*>/gi, ' $&'), 'text/html').body.textContent;
  }

  /** The customer's address, and the other domains that stand in the conversation. */
  function read(talk) {
    var all = (talk.messages || []).slice(), people = [], found = [];
    if (talk.latest_message && !all.some(function (m) { return m.id === talk.latest_message.id; })) { all.push(talk.latest_message); }
    all.sort(function (a, b) { return (a.delivered_at || Infinity) - (b.delivered_at || Infinity) || 0; });
    // who wrote first is nearly always the customer; in a conversation that we began it is the person we wrote to
    all.forEach(function (m) {
      [m.from_field].concat(m.reply_to_fields || [], m.to_fields || []).forEach(function (f) {
        if (f && f.address && !ours(f.address) && people.indexOf(f.address) < 0) { people.push(f.address); }
      });
    });
    var email = people.filter(function (a) { return !Facts.isPublicMail(part(a)); })[0] || '';
    people.forEach(function (a) { Names(a, found); });
    Names(talk.subject || '', found);
    all.slice(-20).reverse().forEach(function (m) { Names((words(m.body) || m.preview || '').slice(0, 6000), found); });
    found = found.filter(function (n) { return own.indexOf(n) < 0; });
    email = email || found[0] || people[0] || ''; // the customer writes from Gmail and names the site: that one is looked up
    return { email: email, others: found.filter(function (n) { return n !== Facts.clean(email); }).slice(0, 4) };
  }

  function chosen(ids) {
    var mine = ++turn;
    if (!ids || ids.length !== 1) { return Promise.resolve({ id: '', email: '', others: [] }); }
    return Missive.fetchConversations(ids).then(function (list) {
      if (mine !== turn) { return null; }
      var got = list && list[0] ? read(list[0]) : { email: '', others: [] };
      got.id = String(ids[0]);
      return got;
    }, function () { return mine === turn ? { id: String(ids[0]), email: '', others: [] } : null; });
  }

  window.Desk = {
    locale: ['ar', 'fr'].indexOf(short) >= 0 ? short : 'en',
    ready: function () {
      var strings = STRINGS[window.Desk.locale];
      if (demo || !window.Missive) { return Promise.resolve({ strings: strings, email: asked.get('name') || '', others: [] }); } // the box works by itself
      return Promise.race([late(4000), Missive.fetchUsers().then(function (users) {
        (users || []).forEach(function (u) {
          var address = String(u.email || '').toLowerCase();
          own.push(address);
          if (part(address) && !Facts.isPublicMail(part(address))) { own.push(part(address)); }
        });
      }, function () {})]).then(function () {
        return new Promise(function (go) {
          function begin(next) { if (begun) { return false; } begun = true; go({ strings: strings, email: next.email, others: next.others }); return true; }
          setTimeout(begin, 1500, { email: '', others: [] }); // no conversation is open: the box works by itself
          Missive.on('change:conversations', function (ids) {
            chosen(ids).then(function (next) {
              if (!next || (next.id && next.id === open)) { return; }
              open = next.id;
              if (!begin(next)) { window.Desk.onTicket(next.email); window.Desk.onOthers(next.others); }
            });
          }, { retroactive: true });
        });
      });
    },
    /** Puts the facts into the conversation as a comment, and says which word the button shows afterwards. */
    keep: function (text) {
      if (demo) { parent.postMessage({ comment: text }, location.origin); return 'copied'; }
      if (!window.Missive) { return 'notcopied'; }
      if (!open) { Missive.writeToClipboard(text); return 'clipped'; }
      Missive.comment(text);
      return 'copied';
    },
    fit: function () {
      if (!demo) { return; } // Missive's sidebar scrolls by itself
      requestAnimationFrame(function () { parent.postMessage({ height: Math.ceil(document.getElementById('app').getBoundingClientRect().height) }, location.origin); });
    }
  };
})();
