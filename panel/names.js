/* Finds the domains that people name in a text. Shared services, files and big sites are left out. */
window.Names = (function () {
  'use strict';
  // sites that people name without meaning a site of their own
  var KNOWN = /(^|\.)(google|facebook|fb|instagram|whatsapp|wa|youtube|youtu|twitter|x|t|tiktok|linkedin|snapchat|telegram|shopify|myshopify|wordpress|wix|paypal|stripe|apple|microsoft|amazon|github|crisp|missiveapp|bit|gmail|yahoo|hotmail|outlook|prnt|imgur)\.(com|net|org|me|co|be|gl|ly|chat|sc)(\.\w\w)?$/;
  var DOMAIN = /(?:^|[\s("'<,;:\/@])((?:[a-z0-9\u0621-\u064a](?:[a-z0-9\u0621-\u064a-]*[a-z0-9\u0621-\u064a])?\.)+[a-z]{2,24})(?=$|[\s)"'>,;:!?\/.\u060c\u061b\u061f])/gi;
  var FILE = /\.(png|jpe?g|gif|webp|svg|pdf|docx?|xlsx?|zip|rar|html?|php|js|css|txt|csv|mp[34]|mov|exe|apk)$/i;

  /** Adds the names in the text to the list, each once. */
  return function (text, found) {
    var m;
    DOMAIN.lastIndex = 0;
    while ((m = DOMAIN.exec(String(text)))) {
      var name = Facts.clean(m[1]).replace(/^www\./, '');
      if (name && !FILE.test(name) && !KNOWN.test(name) && !Facts.isPublicMail(name) && found.indexOf(name) < 0) { found.push(name); }
      DOMAIN.lastIndex -= 1; // the space between two names belongs to both
    }
  };
})();
