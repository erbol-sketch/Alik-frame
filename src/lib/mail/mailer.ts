import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env, isProduction } from "@/lib/env";

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const e = env();
  if (!e.SMTP_HOST) return null;
  transporter ??= nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: e.SMTP_PORT,
    secure: e.SMTP_PORT === 465,
    auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASSWORD } : undefined,
  });
  return transporter;
}

export type Mail = { to: string; subject: string; text: string; html: string };

export async function sendMail(mail: Mail): Promise<void> {
  const t = getTransporter();
  if (!t) {
    if (isProduction()) throw new Error("SMTP is not configured (SMTP_HOST is empty)");
    // Development fallback: no SMTP configured — print the email to the server console.
    console.info(`\n──── [dev mail] to: ${mail.to}\nsubject: ${mail.subject}\n${mail.text}\n────\n`);
    return;
  }
  await t.sendMail({ from: env().SMTP_FROM, ...mail });
}
