# How to run local SEO for this client

This folder holds everything SEO for one business:

| File | What it is |
|---|---|
| `BUSINESS-FACTS.md` | The one true name, address, phone, hours, service area and links. Every check is compared against it. Fix this first when something changes. |
| `YYYY-MM-DD-local.md` | One local SEO check per date. Keep the old ones so you can compare month to month. |
| `fixes.md` | What was changed, when, and where (website, Google Business Profile, listings, reviews). |

## Start a session in the right folder

Open a new Claude Code session with the client's main folder as the working folder (the folder that contains this `seo` folder). Then the reports land here and Claude can see the site files.

## The monthly check (copy and paste this)

```
Run the monthly local SEO check for this client. Read seo/BUSINESS-FACTS.md first and flag anything on the site or listings that does not match it. Use /claude-seo:seo-local on the website, free sources only. Save the report as seo/<today's date>-local.md, compare it with the last report in seo/, and tell me what got better, what got worse, and the top 5 fixes.
```

## Other commands

Type `/seo` in the message box to see them all. These are the ones worth using:

| Command | Use it for |
|---|---|
| `/claude-seo:seo-local <url>` | Full local SEO check: Google Business Profile signals, name/address/phone consistency, local schema, reviews, location pages |
| `/claude-seo:seo-page <url>` | One page in depth, after you change it |
| `/claude-seo:seo-schema <url>` | Write the LocalBusiness search code from facts on the site |
| `/claude-seo:seo-google` | Search Console data: searches, positions, quick wins (needs the Google setup done) |

Do not run `/claude-seo:seo-audit` unless you mean to. It crawls up to 100 pages with about 12 agents and uses a lot of your plan.

## What the plugin cannot do

It can read and check, but it cannot log in to Google Business Profile, Yelp, Facebook or other listings. Those changes are done by hand (or by the client). Each report labels every fix with WHERE it happens so you know which ones are yours.

## Monthly routine

1. Run the monthly check above.
2. Fix the website items (that is the part you build).
3. Make one Google Business Profile post and check new reviews have replies.
4. Log what you did in `fixes.md`.
5. Once Search Console is connected: pull the quick wins (searches at position 4 to 10) and improve those pages.
