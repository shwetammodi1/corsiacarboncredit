# Weekly CORSIA market update

Status: **switched on 26 Dec 2026** (owner said yes). It never pushes to `main`. Every run ends in a pull request that the owner reviews and merges.

## Tool

A **Claude Code scheduled task** (cloud routine) on the owner's existing Claude plan. No new paid service, API key or server. It runs every **Monday at 09:00 IST** on this GitHub repository.

## What the routine does each week

1. Collect public news from the past seven days only: new CORSIA labels (Verra, Gold Standard, ART, GCC, ACR, Isometric, Premium T-VER announcements), host-country letters of authorization, ICAO and TAB announcements, published price assessments, and airline tenders. Use public pages only. No paid services. Do not copy articles, tables or figures behind paywalls. icao.int may block automated tools: do not try to get around a block; leave that item out.
2. Keep a fact only when a page that states it could be opened. Record its URL, publisher and date. **Every number (price, volume, date) needs a source link and a date next to it. If there is no source, do not write the line.**
3. Create a branch `weekly-update/YYYY-MM-DD` (the Monday's date) from `main`.
4. If there is at least one confirmed item:
   - Write `src/content/insights/corsia-market-update-YYYY-MM-DD.md` in plain English: short sentences, a "What changed this week" list and a "## Sources" list with dates. Front matter as in other posts, with `author: "shwetam-modi"` and `status: "draft"` so it cannot go live by accident; the owner removes `status: "draft"` (or sets `"published"`) when merging.
   - Update the matching data file and its `checked` date only where a source confirms the change: `src/data/loa-countries.json`, `corsia-supply.json`, `corsia-programmes.json`, `corsia-deadlines.json`, `corsia-prices.json`.
   - Run `npm test` and `node build.mjs`. If either fails, fix it or leave the change out.
   - Commit, push the branch and open a pull request into `main` titled "Weekly CORSIA update, week of YYYY-MM-DD". The description has a short summary of each item and **all sources with dates**.
5. If nothing is confirmed: write no post. Push the branch with one small note file `docs/weekly/YYYY-MM-DD.md` that says "No update this week" and lists what was checked, and open a pull request with the description "No update this week".
6. Never merge the pull request. Never push to `main`.
7. The workflow `.github/workflows/weekly-pr-check.yml` then reviews the PR and comments a ✅/⚠️/❌ checklist: build and tests, a source link on every line with a number or date, external links, source dates within 30 days, banned words, the two backlink pages untouched, and a new post of 300–900 words. Write the post to pass it.
8. Because GitHub Actions may not run (on 26 Dec 2026 the GitHub account showed "locked due to a billing issue"), the routine also runs the same check itself after opening the PR: `BUILD_OUTCOME=success TEST_OUTCOME=success node tools/check-weekly-pr.mjs --base origin/main --out report.md` (only after build and tests really passed), and posts `report.md` as a PR comment. If the check shows ❌, fix the branch and run it again.

## Rules the routine must keep

Never invent facts, people, client names, deals, prices, volumes or registration numbers. Never name our buyers or suppliers. Never mention the company names the owner has excluded (see the owner rules in the brief). Never delete a page or change a URL. Keep the ICAO non-affiliation line. Do not publish a project as "available" or "for sale".

## To stop it

Ask in Claude Code: "stop the weekly CORSIA update".
