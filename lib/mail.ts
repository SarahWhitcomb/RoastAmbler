import nodemailer from "nodemailer";

export async function sendMail(message: { to: string; subject: string; text: string }) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT);
  const from = process.env.SMTP_FROM;
  if (!host || !Number.isInteger(port) || !from) {
    throw new Error("SMTP is not configured");
  }

  const transport = nodemailer.createTransport({ host, port, secure: false });
  await transport.sendMail({ from, to: message.to, subject: message.subject, text: message.text });
}
