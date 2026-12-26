# Weekly CORSIA market update

Status: **ready, not switched on.** It waits for the owner's yes (copilot prompt, step 8).

## Tool

A **Claude Code scheduled task** (cloud routine) on the owner's existing Claude plan. It needs no new paid service, API key or server. It runs once a week (suggested: Monday 09:00 IST), works on this GitHub repository, and pushes to `main` only when the build passes. Cloudflare Pages then deploys as usual.

Free alternatives were checked and do not fit. GitHub Actions can run the build but cannot research and write without a paid AI API. RSS tools only collect links; they do not write a post.

## What the routine does each week

1. Collect public news from the past seven days only: new CORSIA labels (Verra, Gold Standard, ART, GCC, ACR announcements), host-country letters of authorization, ICAO / TAB announcements, published price assessments, and airline tenders. Use public pages only. No paid services, no copying of articles, tables or figures behind paywalls.
2. Keep a fact only when a page that states it could be opened, and record its URL, publisher and date.
3. If there is at least one confirmed item:
   - Write `src/content/insights/corsia-market-update-YYYY-MM-DD.md` in plain English. Use short sentences, a "What changed this week" list and a "## Sources" list with dates. Author: the real author when one exists in `src/data/authors.js`.
   - Update the matching data file and its `checked` date: `src/data/loa-countries.json`, `corsia-supply.json`, `corsia-programmes.json`, `corsia-deadlines.json`. If a published price assessment is confirmed, add it to `src/data/corsia-prices.json` and update the "checked" date for /corsia-price/ in `build.mjs` (BUSINESS_PAGES).
   - Run `npm test` and `node build.mjs`. If either fails, commit nothing.
   - Commit and push to `main`. The new post appears in the sitemap automatically.
4. If nothing is confirmed, publish nothing. Instead, open a GitHub issue titled "No confirmed CORSIA news, week of YYYY-MM-DD". That issue is the note to the owner.

## Rules the routine must keep

Never invent facts, people, client names, deals, prices or registration numbers. Never name our buyers or suppliers. Never mention the company names the owner has excluded (see the owner rules in the brief). Never delete a page or change a URL. Keep the ICAO non-affiliation line.

## To switch it on

Ask in Claude Code: "switch on the weekly CORSIA update" (it uses `/schedule` with the steps above). To stop it, ask "stop the weekly CORSIA update".
