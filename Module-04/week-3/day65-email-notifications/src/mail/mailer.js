const fs = require('node:fs/promises');
const path = require('node:path');
const { maskEmail } = require('../utils');

// JavaScript equivalent of the course's MailerService interface.
// Any implementation must provide send({to, subject, html, text, idempotencyKey}).
class ConsoleMailerService {
  constructor(outputDirectory = path.join(process.cwd(), 'tmp', 'mail')) {
    this.outputDirectory = outputDirectory;
  }

  async send(message) {
    validateMail(message);
    await fs.mkdir(this.outputDirectory, { recursive: true });
    const safeName = `${Date.now()}-${Math.random().toString(16).slice(2)}.html`;
    const filePath = path.join(this.outputDirectory, safeName);
    await fs.writeFile(filePath, message.html, 'utf8');
    // Never log the complete recipient or message body.
    console.log(`[mail] preview saved=${filePath} to=${maskEmail(message.to)} subject="${message.subject}"`);
  }
}

class BrokenMailerService {
  async send() {
    throw new Error('Simulated mail provider outage');
  }
}

function validateMail(message) {
  if (!message || typeof message !== 'object') throw new TypeError('Mail message is required.');
  for (const field of ['to', 'subject', 'html', 'text']) {
    if (typeof message[field] !== 'string' || !message[field].trim()) {
      throw new TypeError(`Mail field "${field}" must be a non-empty string.`);
    }
  }
}

module.exports = { ConsoleMailerService, BrokenMailerService, validateMail };
