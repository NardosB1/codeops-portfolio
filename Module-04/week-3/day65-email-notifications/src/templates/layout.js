const { escapeHtml } = require('../utils');

function headerHtml() {
  return `<div style="background:#17365d;color:#ffffff;padding:20px;font-family:Arial,sans-serif"><strong>Addis Eats</strong></div>`;
}
function footerHtml() {
  return `<p style="color:#667085;font-size:12px">This is a transactional receipt for an action you requested.</p>`;
}
function wrapHtml(content) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f4f6f8;font-family:Arial,sans-serif;color:#202124"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr><td align="center" style="padding:20px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-collapse:collapse"><tr><td>${headerHtml()}<main style="padding:24px">${content}</main><div style="padding:0 24px 24px">${footerHtml()}</div></td></tr></table></td></tr></table></body></html>`;
}
function safe(value) { return escapeHtml(value); }
module.exports = { wrapHtml, safe };
