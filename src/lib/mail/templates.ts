import "server-only";
import { env } from "@/lib/env";
import type { Mail } from "./mailer";

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string, cta: { label: string; url: string }) {
  return `<!doctype html><html><body style="margin:0;background:#0D1B2A;font-family:Arial,sans-serif;color:#F8F4EC">
  <div style="max-width:520px;margin:0 auto;padding:48px 24px">
    <div style="letter-spacing:.4em;font-size:13px;opacity:.7">ALIK FRAME</div>
    <h1 style="font-weight:400;font-size:26px;margin:24px 0 16px">${escape(title)}</h1>
    <p style="line-height:1.6;opacity:.85">${body}</p>
    <a href="${cta.url}" style="display:inline-block;margin-top:24px;padding:14px 28px;background:#F8F4EC;color:#0D1B2A;border-radius:999px;text-decoration:none">${escape(cta.label)}</a>
    <p style="margin-top:32px;font-size:12px;opacity:.5">Если вы не запрашивали это письмо, просто проигнорируйте его.</p>
  </div></body></html>`;
}

export function verifyEmailMail(to: string, firstName: string, token: string): Mail {
  const url = `${env().APP_URL}/verify-email?token=${encodeURIComponent(token)}`;
  return {
    to,
    subject: "Подтвердите email — Alik Frame Academy",
    text: `${firstName}, подтвердите email по ссылке (действует 24 часа): ${url}`,
    html: layout(
      "Подтвердите email",
      `${escape(firstName)}, спасибо за регистрацию. Подтвердите адрес почты, чтобы получить доступ к урокам. Ссылка действует 24 часа.`,
      { label: "Подтвердить email", url },
    ),
  };
}

export function resetPasswordMail(to: string, firstName: string, token: string): Mail {
  const url = `${env().APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
  return {
    to,
    subject: "Восстановление пароля — Alik Frame Academy",
    text: `${firstName}, чтобы задать новый пароль, перейдите по ссылке (действует 1 час): ${url}`,
    html: layout(
      "Восстановление пароля",
      `${escape(firstName)}, мы получили запрос на смену пароля. Ссылка действует 1 час.`,
      { label: "Задать новый пароль", url },
    ),
  };
}
