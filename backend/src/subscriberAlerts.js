const fs = require('fs');
const path = require('path');
const { sendEmail } = require('./emailService');

const PREFS_PATH = path.join(__dirname, '../configs/subscriberPreferences.json');

function readPreferences() {
  try {
    if (!fs.existsSync(PREFS_PATH)) {
      return { users: {} };
    }
    const raw = fs.readFileSync(PREFS_PATH, 'utf8');
    if (!raw) {
      return { users: {} };
    }
    const parsed = JSON.parse(raw);
    if (!parsed.users || typeof parsed.users !== 'object') {
      return { users: {} };
    }
    return parsed;
  } catch (error) {
    console.error('Failed to read subscriber alert preferences:', error.message);
    return { users: {} };
  }
}

function writePreferences(data) {
  try {
    fs.writeFileSync(PREFS_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to write subscriber alert preferences:', error.message);
  }
}

function normalizeFrequency(value) {
  const input = String(value || '').trim().toLowerCase();
  if (input === 'daily') return 'Daily';
  if (input === 'weekly') return 'Weekly';
  return 'Instant';
}

function isFrequencyReady(frequency, lastSentAtIso, nowMs) {
  if (!lastSentAtIso) return true;

  const lastSentMs = Date.parse(lastSentAtIso);
  if (Number.isNaN(lastSentMs)) return true;

  const elapsedMs = nowMs - lastSentMs;
  if (frequency === 'Daily') return elapsedMs >= 24 * 60 * 60 * 1000;
  if (frequency === 'Weekly') return elapsedMs >= 7 * 24 * 60 * 60 * 1000;
  return true;
}

function eventSignature(eventData) {
  return [
    eventData.Date_Time || '',
    eventData.Host_Name || eventData.Hostname || '',
    eventData.Error_Str || eventData.Description || '',
    eventData.Severity || '',
    eventData.LineNum || ''
  ].join('|');
}

function eventText(eventData) {
  return [
    eventData.Severity || '',
    eventData.Host_Name || eventData.Hostname || '',
    eventData.Subject || '',
    eventData.Title || '',
    eventData.Error_Str || eventData.Description || '',
    eventData.LineNum || ''
  ].join(' ').toLowerCase();
}

function parseTerms(rawInput) {
  return String(rawInput || '')
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
}

function matchesKeywordsAndSubjects(keywords, subjects, eventData) {
  const terms = [
    ...parseTerms(keywords),
    ...parseTerms(subjects)
  ];

  if (terms.length === 0) return true;

  const uniqueTerms = Array.from(new Set(terms));
  const haystack = eventText(eventData);
  return uniqueTerms.some((term) => haystack.includes(term));
}

function buildMatchedTerms(keywords, subjects, eventData) {
  const terms = Array.from(new Set([
    ...parseTerms(keywords),
    ...parseTerms(subjects)
  ]));
  const haystack = eventText(eventData);
  return terms.filter((term) => haystack.includes(term));
}

function buildEmailBody(email, eventData, frequency, keywords, subjects, matchedTerms) {
  const subjectList = String(subjects || '').trim();
  const keywordList = String(keywords || '').trim();
  const matchSummary = Array.isArray(matchedTerms) && matchedTerms.length > 0
    ? matchedTerms.join(', ')
    : 'No specific term';

  const host = eventData.Host_Name || eventData.Hostname || 'Unknown host';
  const severity = eventData.Severity || 'Unknown';
  const message = eventData.Error_Str || eventData.Description || 'No description provided';
  const occurredAt = eventData.Date_Time || new Date().toISOString();

  return `
    <p>Hello ${email},</p>
    <p>DigiClips alert matched your saved configuration.</p>
    <ul>
      <li><strong>Matched Terms:</strong> ${matchSummary}</li>
      <li><strong>Severity:</strong> ${severity}</li>
      <li><strong>Host:</strong> ${host}</li>
      <li><strong>Message:</strong> ${message}</li>
      <li><strong>Occurred At:</strong> ${occurredAt}</li>
      <li><strong>Frequency:</strong> ${frequency}</li>
      <li><strong>Keywords:</strong> ${keywordList || 'All events'}</li>
      <li><strong>Subjects:</strong> ${subjectList || 'All subjects'}</li>
    </ul>
  `;
}

function matchesKeywords(keywords, eventData) {
  const raw = String(keywords || '').trim();
  if (!raw) return true;

  const terms = raw
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);

  if (terms.length === 0) return true;

  const haystack = eventText(eventData);
  return terms.some((term) => haystack.includes(term));
}

function appendDeliveryHistory(alert, entry) {
  if (!Array.isArray(alert.deliveryHistory)) {
    alert.deliveryHistory = [];
  }
  alert.deliveryHistory.unshift(entry);
  if (alert.deliveryHistory.length > 30) {
    alert.deliveryHistory = alert.deliveryHistory.slice(0, 30);
  }
}

async function processEvent(eventData) {
  const prefs = readPreferences();
  const users = prefs.users || {};
  const nowMs = Date.now();
  const signature = eventSignature(eventData);
  let didUpdate = false;

  for (const [email, userPrefs] of Object.entries(users)) {
    if (!userPrefs || !userPrefs.alert) continue;

    const alert = userPrefs.alert;
    const frequency = normalizeFrequency(alert.frequency);
    const keywords = alert.keywords || '';
    const subjects = alert.subjects || '';

    if (!matchesKeywordsAndSubjects(keywords, subjects, eventData)) continue;

    if (!isFrequencyReady(frequency, alert.lastSentAt, nowMs)) continue;

    // Avoid duplicate sends for the same event signature when frequency is Instant.
    if (frequency === 'Instant' && alert.lastEventSignature === signature) continue;

    const matchedTerms = buildMatchedTerms(keywords, subjects, eventData);
    const subject = `[DigiClips Alert] ${eventData.Severity || 'Event'} on ${eventData.Host_Name || 'Host'}`;
    const html = buildEmailBody(email, eventData, frequency, keywords, subjects, matchedTerms);

    try {
      await sendEmail(email, subject, html);
      const sentAt = new Date().toISOString();
      alert.lastSentAt = sentAt;
      alert.lastEventSignature = signature;
      alert.lastSendStatus = 'success';
      alert.lastSendError = null;
      appendDeliveryHistory(alert, {
        sentAt,
        status: 'success',
        severity: eventData.Severity || 'Unknown',
        host: eventData.Host_Name || eventData.Hostname || 'Unknown host',
        message: eventData.Error_Str || eventData.Description || '',
        frequency
      });
      didUpdate = true;
    } catch (error) {
      console.error(`Subscriber alert send failed for ${email}:`, error.message);
      const failedAt = new Date().toISOString();
      alert.lastSendStatus = 'failed';
      alert.lastSendError = error.message;
      appendDeliveryHistory(alert, {
        sentAt: failedAt,
        status: 'failed',
        severity: eventData.Severity || 'Unknown',
        host: eventData.Host_Name || eventData.Hostname || 'Unknown host',
        message: eventData.Error_Str || eventData.Description || '',
        frequency,
        error: error.message
      });
      didUpdate = true;
    }
  }

  if (didUpdate) {
    writePreferences(prefs);
  }
}

module.exports = { processEvent };
