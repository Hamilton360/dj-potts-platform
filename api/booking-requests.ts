import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";

const allowedTypes = new Set(["Birthday","Private party","Wedding","School event","Club / nightlife","Community event","Corporate event","Other"]);
const allowedSettings = new Set(["Indoor","Outdoor","Both","Not sure yet"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const send = (res: any, status: number, body: unknown) => res.status(status).json(body);

function localDate() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone:"America/New_York", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Method not allowed." });
  }
  const origin = req.headers.origin;
  const host = String(req.headers.host || "").toLowerCase();
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== host) return send(res, 403, { error: "Request origin is not allowed." });
    } catch { return send(res, 403, { error: "Request origin is not allowed." }); }
  }
  try {
    const b = req.body || {};
    if (typeof b !== "object" || Array.isArray(b)) return send(res, 400, { error: "Invalid request body." });
    // Honeypot: bots fill this hidden field; respond as if accepted without storing it.
    if (String(b.website || "").trim()) return send(res, 201, { ok: true, referenceCode: "DJAP-RECEIVED" });
    const required = ["fullName","email","phone","eventType","eventDate","startTime","endTime","venueName","venueAddress","guestCount","setting"];
    for (const key of required) if (!String(b[key] ?? "").trim()) return send(res, 400, { error: "Please complete all required fields." });
    const email = String(b.email).trim().toLowerCase();
    if (!emailPattern.test(email) || email.length > 254) return send(res, 400, { error: "Enter a valid email address." });
    if (!allowedTypes.has(b.eventType)) return send(res, 400, { error: "Select a valid event type." });
    if (!allowedSettings.has(b.setting)) return send(res, 400, { error: "Select a valid event setting." });
    const guests = Number(b.guestCount);
    if (!Number.isInteger(guests) || guests < 1 || guests > 10000) return send(res, 400, { error: "Enter a valid guest count." });
    const eventDate = String(b.eventDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return send(res, 400, { error: "Choose a valid event date." });
    const parsedDate = new Date(eventDate + "T00:00:00Z");
    if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0,10) !== eventDate) return send(res, 400, { error: "Choose a valid event date." });
    const earliest = new Date(localDate() + "T00:00:00Z");
    earliest.setUTCDate(earliest.getUTCDate() + 30);
    if (eventDate < earliest.toISOString().slice(0,10)) return send(res, 400, { error: "Booking requests require at least 30 days' notice." });
    const startTime = String(b.startTime), endTime = String(b.endTime);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) || endTime === startTime) return send(res, 400, { error: "Start and end times can't be the same. Events that run past midnight are fine." });
    const fullName=String(b.fullName).trim(), phone=String(b.phone).trim(), venueName=String(b.venueName).trim(), venueAddress=String(b.venueAddress).trim();
    const music=String(b.musicPreferences||"").trim(), equipment=String(b.equipmentNeeds||"").trim(), notes=String(b.specialRequests||"").trim();
    if (fullName.length > 160 || phone.length > 40 || venueName.length > 180 || venueAddress.length > 500 || music.length > 3000 || equipment.length > 2000 || notes.length > 3000) return send(res, 400, { error: "One or more fields are too long." });
    if (!process.env.DATABASE_URL) return send(res, 503, { error: "Booking submission is temporarily unavailable. Please contact DJ AP directly." });
    const sql = neon(process.env.DATABASE_URL);
    const referenceCode = "DJAP-" + new Date().getFullYear() + "-" + randomUUID().replace(/-/g,"").slice(0,8).toUpperCase();
    const inserted = await sql`
      WITH customer_row AS (
        INSERT INTO customers (full_name,email,phone)
        VALUES (${fullName},${email},${phone})
        ON CONFLICT (lower(email)) DO UPDATE
          SET updated_at=now()
        RETURNING id
      ), booking_row AS (
        INSERT INTO booking_requests
          (reference_code,customer_id,event_type,event_date,start_time,end_time,venue_name,venue_address,guest_count,indoor_outdoor,music_preferences,equipment_needs,special_requests)
        SELECT ${referenceCode}, id, ${b.eventType}, ${eventDate}, ${startTime}, ${endTime}, ${venueName}, ${venueAddress}, ${guests}, ${b.setting}, ${music||null}, ${equipment||null}, ${notes||null}
        FROM customer_row
        RETURNING id, reference_code
      ), audit_row AS (
        INSERT INTO audit_events (action,entity_type,entity_id,details)
        SELECT 'booking_request_submitted','booking_request',id,jsonb_build_object('referenceCode',reference_code,'source','website','submittedName',${fullName}::text,'submittedPhone',${phone}::text)
        FROM booking_row
        RETURNING id
      )
      SELECT booking_row.reference_code FROM booking_row JOIN audit_row ON true
    `;
    if (!inserted.length) throw new Error("Booking request was not created.");
    return send(res, 201, { ok: true, referenceCode: inserted[0].reference_code });
  } catch (error) {
    console.error("Booking request error:", error instanceof Error ? error.message : "unknown");
    return send(res, 500, { error: "We couldn't submit your request right now. Please try again later." });
  }
}
