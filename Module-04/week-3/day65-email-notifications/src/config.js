module.exports = {
  port: Number(process.env.PORT || 3000),
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  mailerMode: process.env.MAILER_MODE || 'console'
};
