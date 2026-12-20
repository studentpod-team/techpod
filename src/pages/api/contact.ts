// Contact form backend: validates an enquiry and emails it over SMTP.
// Runs on the server only; every other page stays static.
import type { APIRoute } from 'astro';
import { CONTACT_TO, SMTP_HOST, SMTP_PASS, SMTP_PORT, SMTP_USER } from 'astro:env/server';
import nodemailer from 'nodemailer';

export const prerender = false;

const MAX_BODY = 20_000; // bytes
const EMAIL = /^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]+$/;

const reply = (status: number, body: { ok: boolean; error?: string }) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request }) => {
  const isJson = request.headers.get('content-type')?.includes('application/json') ?? false;
  // With JavaScript the form posts JSON; without it, a normal form post that we redirect back to the page.
  const done = () => (isJson ? reply(200, { ok: true }) : new Response(null, { status: 303, headers: { Location: '/#contact' } }));

  let data: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply(413, { ok: false, error: 'Message is too long.' });
    if (isJson) {
      data = JSON.parse(raw) ?? {};
    } else {
      const form = new URLSearchParams(raw);
      data = { ...Object.fromEntries(form), services: form.getAll('services') };
    }
  } catch {
    return reply(400, { ok: false, error: 'Invalid request.' });
  }

  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  if (text(data._gotcha)) return done(); // honeypot filled: pretend it worked, send nothing

  const name = text(data.name);
  const email = text(data.email);
  const message = text(data.message);
  const services = (Array.isArray(data.services) ? data.services.map(text).join(', ') : text(data.services)).slice(0, 300);
  const plan = text(data.plan).slice(0, 100);

  // Line breaks are rejected in name and email because both go into mail headers.
  if (!name || name.length > 100 || /[\r\n]/.test(name) || email.length > 200 || !EMAIL.test(email) || !message || message.length > 5000) {
    return reply(400, { ok: false, error: 'Please check your name, email and message.' });
  }

  if (!SMTP_USER || !SMTP_PASS || !CONTACT_TO) {
    console.error('contact: SMTP_USER, SMTP_PASS or CONTACT_TO is not set');
    return reply(503, { ok: false, error: 'The form is not available right now.' });
  }

  try {
    const mailer = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      requireTLS: SMTP_HOST === 'smtp.gmail.com',
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 8000,
      socketTimeout: 10000,
    });
    await mailer.sendMail({
      from: { name: 'TechPod website', address: SMTP_USER },
      to: CONTACT_TO,
      replyTo: { name, address: email },
      subject: `Project enquiry from ${name}`,
      text: [`Name: ${name}`, `Email: ${email}`, services && `Needs: ${services}`, plan && `Interested in plan: ${plan}`, '', message]
        .filter((line, i) => line !== '' || i > 3)
        .join('\n'),
    });
  } catch (error) {
    console.error('contact: sending failed', error instanceof Error ? error.message : error);
    return reply(502, { ok: false, error: 'Sending failed.' });
  }

  return done();
};
