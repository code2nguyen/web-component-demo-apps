// Email through nodemailer to the local MailDev SMTP server.
import nodemailer from 'nodemailer'
import './env.js'

export const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT), secure: false, ignoreTLS: true
})

const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export async function sendMail({ to, subject, lines, link }, log) {
  const text = [...lines, link ? `\n${link}` : ''].join('\n')
  const html = `${lines.map(l => `<p>${escape(l)}</p>`).join('')}${link ? `<p><a href="${escape(link)}">${escape(link)}</a></p>` : ''}`
  try {
    await mailer.sendMail({ from: process.env.MAIL_FROM, to, subject, text, html })
  } catch (error) {
    log?.error({ err: error, to, subject }, 'email failed')
  }
}
