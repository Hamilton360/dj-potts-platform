import { neon } from "@neondatabase/serverless";

const allowedTypes = new Set(["Birthday","Private party","Wedding","School event","Club / nightlife","Community event","Corporate event","Other"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const send = (res, status, body) => res.status(status).json(body);

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed." });
  try {
    const b = req.body || {};
    const required = ["fullName","email","phone","eventType","eventDate","startTime","endTime","venueName","venueAddress","guestCount","setting"];
    for (const key of required) if (!String(b[key] ?? "").trim()) return send(res, 400, { error: "Please complete all required fields." });
    if (!emailPattern.test(String(b.email)) || String(b.email).length > 254) return send(res, 400, { error: "Enter a valid email address." });
    if (!allowedTypes.has(b.eventType)) return send(res, 400, { error: "Select a valid event type." });
    const guests = Number(b.guestCount);
    if (!Number.isInteger(guests) || guests < 1 || guests > 10000) return send(res, 400, { error: "Enter a valid guest count." });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.eventDate) || new Date(b.eventDate + "T00:00:00Z") < new Date(new Date().toISOString().slice(0,10) + "T00:00:00Z")) return send(res, 400, { error: "Choose a valid future event date." });
    const eventDay = new Date(b.eventDate + "T00:00:00");
    const earliest = new Date(); earliest.setHours(0,0,0,0); earliest.setDate(earliest.getDate()+30);
    if (eventDay < earliest) return send(res, 400, { error: "Booking requests require at least 30 days' notice." });
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.endTime) || b.endTime <= b.startTime) return send(res, 400, { error: "End time must be later than start time on the same day." });
    if (String(b.fullName).length > 160 || String(b.phone).length > 40 || String(b.venueName).length > 180 || String(b.venueAddress).length > 500) return send(res, 400, { error: "One or more fields are too long." });
    if (!process.env.DATABASE_URL) return send(res, 503, { error: "Booking submission is temporarily unavailable. Please contact DJ Potts directly." });
    const sql = neon(process.env.DATABASE_URL);
    const referenceCode = "DJP-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2,8).toUpperCase();
    const customer = await sql`INSERT INTO customers (full_name,email,phone) VALUES (${b.fullName.trim()},${b.email.trim().toLowerCase()},${b.phone.trim()}) ON CONFLICT (lower(email)) DO UPDATE SET full_name=EXCLUDED.full_name, phone=EXCLUDED.phone, updated_at=now() RETURNING id`;
    const inserted = await sql`INSERT INTO booking_requests (reference_code,customer_id,event_type,event_date,start_time,end_time,venue_name,venue_address,guest_count,indoor_outdoor,music_preferences,equipment_needs,special_requests) VALUES (${referenceCode},${customer[0].id},${b.eventType},${b.eventDate},${b.startTime},${b.endTime},${b.venueName.trim()},${b.venueAddress.trim()},${guests},${b.setting},${b.musicPreferences || null},${b.equipmentNeeds || null},${b.specialRequests || null}) RETURNING id`;
    await sql`INSERT INTO audit_events (action,entity_type,entity_id,details) VALUES ('booking_request_submitted','booking_request',${inserted[0].id},${JSON.stringify({referenceCode,source:"website"})}::jsonb)`;
    return send(res, 201, { ok: true, referenceCode });
  } catch (error) {
    console.error("Booking request error:", error);
    return send(res, 500, { error: "We couldn't submit your request right now. Please try again later." });
  }
}