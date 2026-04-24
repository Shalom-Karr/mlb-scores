# MLB Scores GroupMe Bot (Google Apps Script)

A Google Apps Script that listens for commands in your GroupMe group and posts today's MLB scores back to the chat. Pulls live data from the free MLB StatsAPI (`statsapi.mlb.com`) — no API key needed.

**Triggers on any of these commands** (case-insensitive, with or without `/` or `!` prefix):

- `scores` / `score`
- `mlb`
- `games` / `game`

Examples that all work: `scores`, `/scores`, `!mlb`, `mlb`, `Games`.

---

## What you need before starting

1. A Google account (for Apps Script)
2. A GroupMe account, and the group you want the bot in
3. Your GroupMe Bot ID (the script is preconfigured with `a1ce15473da547ab1940778f53` — **double-check this is your full Bot ID, since standard GroupMe bot IDs are 32 hex characters and yours appears shorter; if so, replace it in `Code.gs`**)

---

## Step 1 — Register the GroupMe bot

If you already created the bot and have the Bot ID, skip to Step 2.

1. Go to https://dev.groupme.com/bots
2. Sign in with your GroupMe account
3. Click **Create Bot**
4. Pick the group you want the bot in
5. Give it a name (e.g. `MLB Scores`)
6. Leave the **Callback URL** blank for now — we'll come back and fill it in once the Apps Script is deployed
7. Click **Submit**
8. Copy the **Bot ID** that GroupMe shows you — you'll paste it into the script

---

## Step 2 — Create the Apps Script project

1. Go to https://script.google.com
2. Click **New project**
3. Rename the project (top-left, where it says "Untitled project") to something like `MLB GroupMe Bot`
4. Delete the default `function myFunction() {}` placeholder in `Code.gs`
5. Open `Code.gs` from this folder, copy the entire contents, and paste it into the Apps Script editor
6. At the top of the file, confirm `GROUPME_BOT_ID` matches the Bot ID GroupMe gave you. If it doesn't match, replace it.
7. Click the **Save** icon (or `Ctrl+S`)

---

## Step 3 — Test the script before deploying

Quick sanity check that the script can reach both APIs:

1. In the Apps Script editor, in the function dropdown at the top, select `testPost`
2. Click **Run**
3. The first time you run it, Google will prompt you to authorize the script:
   - Click **Review permissions**
   - Pick your Google account
   - You'll see a "Google hasn't verified this app" warning — this is normal for a personal Apps Script. Click **Advanced** → **Go to [your project name] (unsafe)** → **Allow**
4. Check your GroupMe group — you should see the bot post today's scores (or a "No MLB games scheduled" message if it's the offseason / off day)

If the post lands in GroupMe, you're good. If not, check the **Execution log** at the bottom of the Apps Script editor for errors.

---

## Step 4 — Deploy as a Web App

This gives the script a public URL that GroupMe can call when someone posts a message.

1. In the Apps Script editor, click **Deploy** (top-right) → **New deployment**
2. Click the gear icon next to "Select type" → choose **Web app**
3. Fill in:
   - **Description**: `MLB scores bot v1` (anything you want)
   - **Execute as**: `Me (your-email@gmail.com)`
   - **Who has access**: `Anyone`  ← **must be "Anyone"**, otherwise GroupMe can't reach it
4. Click **Deploy**
5. Authorize again if prompted (same flow as Step 3)
6. Copy the **Web app URL** that ends in `/exec` — you'll need this in the next step

> Anytime you change `Code.gs` later, you must redeploy: **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**. Re-using "Manage deployments" keeps the same URL so you don't have to update the GroupMe bot.

---

## Step 5 — Connect the bot's callback URL

1. Go back to https://dev.groupme.com/bots
2. Click your bot's name to edit it
3. Paste the Apps Script Web app URL (from Step 4) into the **Callback URL** field
4. Click **Submit**

GroupMe will now POST every group message to your Apps Script. The script ignores everything that isn't a recognized command.

---

## Step 6 — Try it in your group

In your GroupMe group, type:

```
scores
```

The bot should reply within a few seconds with today's scores formatted like:

```
MLB — 2026-04-24
NYY 5 @ BOS 3 (F)
LAD 2 @ SF 4 (▼ 7th)
HOU @ SEA — 9:40 PM
```

---

## Customization tips

- **Change the trigger words**: edit `COMMAND_PATTERN` at the top of `Code.gs`. It's a regex — current pattern matches `scores`, `score`, `mlb`, `games`, `game` with optional `/` or `!` prefix.
- **Change time zone for game-time display**: in the Apps Script editor, click the gear icon (Project Settings) → set the **Time zone** to your local zone. The script reads it via `Session.getScriptTimeZone()`.
- **Show only specific teams**: inside `buildScoresMessage()`, filter `games` before mapping — e.g. `games.filter(g => ['NYY','BOS'].includes(g.teams.home.team.abbreviation) || ['NYY','BOS'].includes(g.teams.away.team.abbreviation))`
- **Add more commands later** (standings, schedule, individual team): add another endpoint from the StatsAPI docs (https://statsapi.mlb.com/docs/) and route via a second regex match in `doPost`.

---

## Troubleshooting

**Bot doesn't reply in the group**
- Confirm the callback URL in https://dev.groupme.com/bots ends in `/exec` (not `/dev`)
- Open Apps Script → **Executions** (left sidebar, clock icon) — you should see a `doPost` entry every time someone posts in the group. If not, GroupMe isn't reaching the script.
- Check that **Who has access** on the deployment is `Anyone`, not `Anyone with Google account`

**`testPost` works but commands in the group don't**
- The deployment URL and the bot's callback URL don't match — copy it again
- Check the message text actually matches `COMMAND_PATTERN`

**Posts as the wrong bot / nothing posts**
- Confirm `GROUPME_BOT_ID` in `Code.gs` matches exactly what https://dev.groupme.com/bots shows for your bot
- Check Apps Script **Executions** logs — look for HTTP errors from `api.groupme.com`

**"Authorization required" loop**
- After editing the script, you sometimes need to re-run `testPost` once from the editor to re-trigger the consent dialog before redeploying

**Script stops responding after a long quiet period**
- Apps Script web apps are stateless and serverless — they don't sleep. If it stops, check Executions logs for quota errors (UrlFetchApp has a daily quota; consumer Google accounts get 20,000 calls/day, well above what a chat bot needs)

---

## Files in this folder

- `Code.gs` — the Apps Script source. Paste this into your `Code.gs` in the Apps Script editor.
- `README.md` — this file.

## Credits

- Scores from MLB StatsAPI (`https://statsapi.mlb.com/docs/`) — free public endpoint, no key.
- GroupMe bot API: https://dev.groupme.com/docs/v3
