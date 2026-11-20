import { neon } from "@neondatabase/serverless";
import { requireStaff, send } from "../_lib/admin-auth";

const statuses = new Set(["new_request","under_review","awaiting_quote","quote_sent","awaiting_agreement","awaiting_deposit","confirmed","upcoming","in_progress","completed","declined","cancelled"]);

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  const staff = await requireStaff(req, res, ["owner","manager","booking_coordinator"]);
  if (!staff) return;
  if (req.method === "GET") {
    try {
      const sql = neon(process.env.DATABASE_URL!);
      const rows = await sql`
        SELECT br.id, br.reference_code, c.full_name AS customer, c.email, c.phone,
               br.event_type, br.event_date, br.start_time, br.end_time, br.venue_name,
               br.venue_address, br.guest_count, br.indoor_outdoor, br.music_preferences,
               br.equipment_needs, br.special_requests, br.status, br.created_at
        FROM booking_requests br JOIN customers c ON c.id = br.customer_id
        ORDER BY br.event_date ASC, br.created_at DESC LIMIT 250
      `;
      return send(res, 200, { bookings: rows });
    } catch (error) {
      console.error("Admin bookings read failed:", error);
      return send(res, 500, { error: "Unable to load bookings." });
    }
  }
  if (req.method === "PATCH") {
    const id = String(req.body?.id || "");
    const status = String(req.body?.status || "");
    if (!/^[0-9a-f-]{36}$/i.test(id) || !statuses.has(status)) return send(res, 400, { error: "A valid booking and status are required." });
    try {
      const sql = neon(process.env.DATABASE_URL!);
      const rows = await sql`
        WITH changed AS (
          UPDATE booking_requests SET status = ${status}, updated_at = now()
          WHERE id = ${id}::uuid
          RETURNING id, reference_code, status
        ), logged AS (
          INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details)
          SELECT ${staff.id}::uuid, 'booking_status_changed', 'booking_request', id,
                 jsonb_build_object('referenceCode', reference_code, 'status', status)
          FROM changed RETURNING id
        )
        SELECT changed.* FROM changed JOIN logged USING (id)
      `;
      if (!rows.length) return send(res, 404, { error: "Booking not found." });
      return send(res, 200, { booking: rows[0] });
    } catch (error) {
      console.error("Admin booking update failed:", error);
      return send(res, 500, { error: "Unable to update this booking." });
    }
  }
  res.setHeader("Allow", "GET, PATCH");
  return send(res, 405, { error: "Method not allowed." });
}
