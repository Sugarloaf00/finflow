/**
 * FinFlow 24/7 Free Email Relay (Google Apps Script)
 *
 * Runs at R 0/month on your dedicated FinFlow Gmail account (e.g. finflow.simplemoney@gmail.com).
 * Zero third-party branding, zero IP blocking, up to 100 free emails/day.
 *
 * 60-Second Setup:
 *   1. Sign in to https://script.google.com with your dedicated FinFlow Gmail account.
 *   2. Click "New project", paste this entire file, and set SHARED_SECRET below to any random password.
 *   3. Click Deploy -> New deployment -> Web app:
 *        - Execute as: Me
 *        - Who has access: Anyone
 *   4. Copy the Web App URL (https://script.google.com/macros/s/.../exec) and save it in Cloudflare:
 *        npx wrangler secret put GOOGLE_MAILER_WEBHOOK_URL
 *        npx wrangler secret put GOOGLE_MAILER_SECRET
 */

var SHARED_SECRET = 'REPLACE_WITH_YOUR_RANDOM_SECRET';

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    if (!payload.secret || payload.secret !== SHARED_SECRET) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Unauthorized' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var to = String(payload.to || '').trim();
    var subject = String(payload.subject || 'FinFlow').trim();
    var htmlBody = String(payload.html || '');
    var plainBody = String(payload.text || '');
    var fromName = String(payload.fromName || 'FinFlow Simple Money');
    var replyTo = String(payload.replyTo || '').trim();

    if (!to) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Missing recipient' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var options = {
      name: fromName,
      htmlBody: htmlBody || undefined,
    };
    if (replyTo) {
      options.replyTo = replyTo;
    }

    MailApp.sendEmail(to, subject, plainBody || 'Open this email in an HTML viewer.', options);

    return ContentService.createTextOutput(JSON.stringify({ ok: true, provider: 'google_mailer' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
