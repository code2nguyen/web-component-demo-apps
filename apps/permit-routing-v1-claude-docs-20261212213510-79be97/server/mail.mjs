// Email through the local MailDev SMTP server (nodemailer client).
import nodemailer from 'nodemailer'

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? '127.0.0.1',
  port: Number(process.env.SMTP_PORT ?? 1025),
  secure: false,
  ignoreTLS: true
})
const from = process.env.MAIL_FROM ?? 'Permit routing studio <no-reply@permits.example.test>'

export async function sendMail(log, { to, subject, text }) {
  try {
    await transport.sendMail({ from, to, subject, text })
  } catch (error) {
    log.error({ err: error, to, subject }, 'email delivery failed')
  }
}

export async function smtpReachable() {
  try { await transport.verify(); return true } catch { return false }
}
