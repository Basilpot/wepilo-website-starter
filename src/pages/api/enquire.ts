import type { APIRoute } from 'astro';
import { api } from '../../lib/api';
import { failure, isEmail, readFields, reply } from '../../lib/forms';

export const prerender = false;

/** Proxies the enquiry form to Wepilo POST /inquiries, which emails it to the agency. Never cached. */
export const POST: APIRoute = async ({ request }) => {
  const f = await readFields(request);
  const form = /^[a-z-]{1,20}$/.test(f.form ?? '') ? f.form : 'enquire';
  const send = (status: number, message: string) => {
    const res = reply(request, status, message, form);
    res.headers.set('cache-control', 'no-store');
    return res;
  };

  if (f._hp) return send(202, 'Sent'); // bot honeypot
  if (!f.name) return send(400, 'Please tell us your name.');
  if (!isEmail(f.email)) return send(400, 'Please enter a valid email address.');
  if (!f.message) return send(400, 'Please write a short message.');

  const travellers = Number(f.travellers);
  try {
    await api.enquire({
      name: f.name.slice(0, 120),
      email: f.email,
      phone: f.phone?.slice(0, 40) || undefined,
      trip: f.trip?.slice(0, 200) || undefined,
      departureDate: /^\d{4}-\d{2}-\d{2}$/.test(f.departureDate ?? '') ? f.departureDate : undefined,
      travellers: Number.isInteger(travellers) && travellers > 0 ? travellers : undefined,
      message: f.message.slice(0, 5000),
    });
    return send(202, 'Sent');
  } catch (err) {
    const { status, message } = failure(err);
    return send(status, message);
  }
};
