function formatEtb(santim) {
  if (!Number.isSafeInteger(santim) || santim < 0) {
    throw new TypeError('Amount must be a non-negative integer number of santim.');
  }
  return new Intl.NumberFormat('en-ET', {
    style: 'currency', currency: 'ETB', minimumFractionDigits: 2
  }).format(santim / 100);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function maskEmail(email) {
  const [local = '', domain = ''] = String(email).split('@');
  if (!domain || !local) return '[invalid-email]';
  return `${local.slice(0, 3)}***@${domain}`;
}

module.exports = { formatEtb, escapeHtml, maskEmail };
