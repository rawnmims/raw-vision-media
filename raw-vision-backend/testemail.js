require('dotenv').config()
const { Resend } = require('resend')

new Resend(process.env.RESEND_API_KEY).emails
  .send({
    from: process.env.RESEND_FROM,
    to: ['raw.nmims@gmail.com'],
    subject: 'Resend test',
    html: '<p>It works.</p>',
  })
  .then(r => console.log(r))