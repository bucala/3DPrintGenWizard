// Odosielanie e-mailov cez Cloudflare Email Service (väzba send_email „EMAIL“, odosielateľ env.MAIL_FROM).
// Bez väzby alebo odosielateľa sa nič neodošle a volajúci dostane chybu mail_unavailable.
import { escapeHtml } from './util.js';

export const mailConfigured = (env) => Boolean(env.EMAIL && env.MAIL_FROM);

export async function sendMail(env, { to, subject, text, html }) {
  if (!mailConfigured(env)) throw Object.assign(new Error('mail_unavailable'), { status: 503 });
  try {
    await env.EMAIL.send({ from: { email: env.MAIL_FROM, name: '3D Print Gen Wizard' }, to, subject, text, html });
  } catch (e) {
    throw Object.assign(new Error('mail_failed'), { status: 503, cause: e });
  }
}

const wrap = (title, bodyHtml) => `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#242424">
<div style="max-width:560px;margin:24px auto;background:#fff;border-radius:8px;padding:24px;box-shadow:0 2px 4px rgba(0,0,0,.14)">
<h1 style="font-size:20px;margin:0 0 16px;color:#107c41">${escapeHtml(title)}</h1>${bodyHtml}
<p style="font-size:12px;color:#616161;margin-top:24px">3D Print Gen Wizard</p></div></body></html>`;

/** E-mail s vygenerovaným heslom (registrácia, nové heslo, obnova). */
export function passwordMail({ email, password, appUrl, reason }) {
  const why = {
    register: ['Tvoj účet je vytvorený.', 'Your account has been created.'],
    renew: ['Na tvoju žiadosť sme vygenerovali nové heslo. Staré heslo už neplatí a ostatné zariadenia boli odhlásené.', 'As requested, we generated a new password. The old one no longer works and other devices were signed out.'],
    reset: ['Obnova hesla je dokončená. Staré heslo už neplatí a všetky zariadenia boli odhlásené.', 'Your password reset is complete. The old password no longer works and all devices were signed out.'],
  }[reason];
  const subject = '3D Print Gen Wizard – tvoje heslo / your password';
  const text = `${why[0]}

E-mail: ${email}
Heslo: ${password}

Prihlásenie: ${appUrl}

Heslo sme vygenerovali za teba, aby sa v aplikácii nepoužívali firemné ani inde použité heslá. Ulož si ho do správcu hesiel. Nové heslo si vieš kedykoľvek vygenerovať v aplikácii (Účet → Nové heslo) alebo cez „Zabudnuté heslo“.
Ak si o to nežiadal, napíš správcovi aplikácie.

---
${why[1]}

E-mail: ${email}
Password: ${password}

Sign in: ${appUrl}

The password was generated for you so that company or reused passwords are never used in the app. Save it in a password manager.`;
  const html = wrap('3D Print Gen Wizard', `<p>${escapeHtml(why[0])}</p>
<table style="font-size:14px;margin:12px 0"><tr><td style="color:#616161;padding-right:12px">E-mail</td><td>${escapeHtml(email)}</td></tr>
<tr><td style="color:#616161;padding-right:12px">Heslo / Password</td><td><code style="font-size:18px;font-weight:600;letter-spacing:.04em;background:#f5f5f5;padding:4px 8px;border-radius:4px">${escapeHtml(password)}</code></td></tr></table>
<p><a href="${escapeHtml(appUrl)}" style="display:inline-block;background:#107c41;color:#fff;text-decoration:none;padding:8px 16px;border-radius:4px;font-weight:600">Prihlásiť sa / Sign in</a></p>
<p style="font-size:13px;color:#424242">Heslo sme vygenerovali za teba, aby sa v aplikácii nepoužívali firemné ani inde použité heslá. Ulož si ho do správcu hesiel.<br><span style="color:#616161">${escapeHtml(why[1])} Save it in a password manager.</span></p>`);
  return { subject, text, html };
}

/** Odkaz na obnovu hesla (platí 30 minút). */
export function resetMail({ link }) {
  const subject = '3D Print Gen Wizard – obnova hesla / password reset';
  const text = `Niekto (pravdepodobne ty) požiadal o nové heslo. Ak ho chceš, otvor do 30 minút tento odkaz – nové heslo ti potom pošleme e-mailom:
${link}

Ak si o to nežiadal, správu ignoruj – heslo sa nezmení.

---
Someone (probably you) asked for a new password. Open this link within 30 minutes and we will email you a new password. If it was not you, ignore this message.`;
  const html = wrap('Obnova hesla / Password reset', `<p>Niekto (pravdepodobne ty) požiadal o nové heslo. Ak ho chceš, otvor do 30 minút tento odkaz – nové heslo ti potom pošleme e-mailom.</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#107c41;color:#fff;text-decoration:none;padding:8px 16px;border-radius:4px;font-weight:600">Vygenerovať nové heslo / Generate a new password</a></p>
<p style="font-size:13px;color:#616161">Ak si o to nežiadal, správu ignoruj – heslo sa nezmení. If it was not you, ignore this message.</p>`);
  return { subject, text, html };
}

/** Upozornenie, že na existujúci e-mail sa niekto skúsil zaregistrovať (bez prezradenia, že účet existuje). */
export function existsMail({ appUrl }) {
  const subject = '3D Print Gen Wizard – registrácia / sign-up';
  const text = `Niekto sa pokúsil vytvoriť účet s touto e-mailovou adresou, ale účet už existuje. Ak si zabudol heslo, použi v aplikácii „Zabudnuté heslo“: ${appUrl}
Ak si to nebol ty, správu ignoruj.

---
Someone tried to sign up with this address, but the account already exists. If you forgot your password, use "Forgot password" in the app. If it was not you, ignore this message.`;
  const html = wrap('Registrácia / Sign-up', `<p>Niekto sa pokúsil vytvoriť účet s touto e-mailovou adresou, ale účet už existuje. Ak si zabudol heslo, použi v aplikácii „Zabudnuté heslo“.</p>
<p><a href="${escapeHtml(appUrl)}" style="color:#107c41">${escapeHtml(appUrl)}</a></p><p style="font-size:13px;color:#616161">Ak si to nebol ty, správu ignoruj. If it was not you, ignore this message.</p>`);
  return { subject, text, html };
}
