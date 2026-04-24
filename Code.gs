const GROUPME_BOT_ID = 'a1ce15473da547ab1940778f53';
const GROUPME_POST_URL = 'https://api.groupme.com/v3/bots/post';
const MLB_SCHEDULE_URL = 'https://statsapi.mlb.com/api/v1/schedule';
const COMMAND_PATTERN = /^(\/|!)?\s*(scores?|mlb|games?)\b/i;

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);

    if (body.sender_type !== 'user') {
      return ContentService.createTextOutput('');
    }

    const text = (body.text || '').trim();
    if (!COMMAND_PATTERN.test(text)) {
      return ContentService.createTextOutput('');
    }

    const message = buildScoresMessage();
    postToGroupMe(message);
  } catch (err) {
    console.error('doPost error: ' + err);
  }
  return ContentService.createTextOutput('');
}

function buildScoresMessage() {
  const tz = Session.getScriptTimeZone();
  const date = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const url = `${MLB_SCHEDULE_URL}?sportId=1&date=${date}&hydrate=linescore,team`;

  const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (response.getResponseCode() !== 200) {
    return 'MLB scores unavailable right now.';
  }

  const data = JSON.parse(response.getContentText());
  const games = (data.dates && data.dates[0] && data.dates[0].games) || [];

  if (games.length === 0) {
    return `No MLB games scheduled for ${date}.`;
  }

  const lines = games.map(formatGame);
  return `MLB — ${date}\n` + lines.join('\n');
}

function formatGame(g) {
  const away = g.teams.away;
  const home = g.teams.home;
  const status = g.status.detailedState;
  const awayName = (away.team && (away.team.abbreviation || away.team.teamName || away.team.name)) || 'Away';
  const homeName = (home.team && (home.team.abbreviation || home.team.teamName || home.team.name)) || 'Home';

  const preGameStates = ['Scheduled', 'Pre-Game', 'Warmup', 'Delayed Start'];
  if (preGameStates.indexOf(status) !== -1) {
    const tz = Session.getScriptTimeZone();
    const start = Utilities.formatDate(new Date(g.gameDate), tz, 'h:mm a');
    return `${awayName} @ ${homeName} — ${start}`;
  }

  const a = (away.score != null) ? away.score : 0;
  const h = (home.score != null) ? home.score : 0;
  let tag = status;
  if (status === 'Final') tag = 'F';
  else if (status === 'In Progress' && g.linescore && g.linescore.currentInningOrdinal) {
    const half = g.linescore.inningHalf === 'Top' ? '▲' : '▼';
    tag = `${half} ${g.linescore.currentInningOrdinal}`;
  }
  return `${awayName} ${a} @ ${homeName} ${h} (${tag})`;
}

function postToGroupMe(text) {
  const chunks = chunkText(text, 950);
  for (let i = 0; i < chunks.length; i++) {
    UrlFetchApp.fetch(GROUPME_POST_URL, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ bot_id: GROUPME_BOT_ID, text: chunks[i] }),
      muteHttpExceptions: true
    });
  }
}

function chunkText(text, max) {
  if (text.length <= max) return [text];
  const out = [];
  let cur = '';
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const candidate = cur ? cur + '\n' + line : line;
    if (candidate.length > max) {
      if (cur) out.push(cur);
      cur = line;
    } else {
      cur = candidate;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function testPost() {
  postToGroupMe(buildScoresMessage());
}
