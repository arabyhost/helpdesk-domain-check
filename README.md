# ArabyHost Domain Check for help desks

A panel for Zoho Desk, Freshdesk, Crisp and Missive that looks up the customer's domain as the ticket opens: when it
expires, who the registrar is, where its email goes, whether SPF and DMARC are right, and what is
wrong, in plain words. English, Arabic and French.

![A ticket about messages that land in spam. Beside it the panel says that the domain has 11 days left, two SPF records and no DMARC record.](art/screenshot-1.png)

There is no account, no key and no server of ours in between. The agent's own browser asks the
registry of the domain (over RDAP) and Google's public DNS. Of the customer's address only the part
after the @ is used, and shared services such as Gmail are never looked up.

## Where it stands

| | |
|---|---|
| Zoho Desk | runs in a real Zoho Desk account. Sent to Zoho Marketplace, under review. |
| Freshdesk | passes the checks of Freshworks' own developer tool, and the same tests inside its local Freshdesk. Not tried in a real account yet, and not in its marketplace. |
| Crisp | tested against the published functions of Crisp's own widget kit, in a stand-in inbox. Not tried in a real account yet, and not in its marketplace. The panel is a page on our site: https://arabyhost.com/crisp/ |
| Missive | tested against the published functions of Missive's JavaScript library, in a stand-in sidebar. Not tried in a real account yet, and not in its list of integrations. The panel is a page on our site: [arabyhost.com/missive](https://arabyhost.com/missive/) |

What each result means, and what to do about it: [when a domain expires, and how to be warned](https://arabyhost.com/en/guides/domain-expiry-monitoring/).

## Build

```sh
python3 build.py
```

writes the packages to `dist/`. Python 3.8 or later, nothing else. For Freshdesk, Freshworks' `fdk` packs that
folder: `npm install`, `fdk unit-test`, `fdk run`, use the panel once, `fdk pack`.

| Folder | |
|---|---|
| `panel/` | the panel itself, the same for every help desk |
| `panel/facts.js` | what is asked, and how the answers are read |
| `panel/registries.js` | which registry answers for which ending, made from IANA's list by `tools/registries.py` |
| `zoho/`, `freshdesk/` and so on | the manifest and the few lines that talk to each help desk |
| `translations/panel.json` | every text, in three languages |

## Test

```sh
npm install playwright && npx playwright install chromium
node tests/panel.mjs
```

opens the packages in a real browser with a stand-in for each help desk, the registries and the
DNS. `LIVE=1` also asks the real registries about a few real domains.

## Good to know

- Registries without RDAP, such as those of .eg, .sa and .de, give no dates. The panel says so and
  still shows the DNS.
- Zoho Desk lets a page ask ten servers at most, so that package knows nine registries (`SERVERS` in
  `build.py`): .com, .net, .org, .xyz, .online, .store, .shop, .app, .uk, .in and hundreds of newer
  endings. For the others it shows the DNS without the dates. The other packages know all.

MIT licence. Made by [ArabyHost](https://arabyhost.com/en/), web hosting and domains for Egypt and
the Arab world.
