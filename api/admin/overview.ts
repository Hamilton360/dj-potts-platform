import { neon } from "@neondatabase/serverless";
import { requireStaff, send } from "../_lib/admin-auth";

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed." });
  const staff = await requireStaff(req, res, ["owner", "manager", "booking_coordinator"]);
  if (!staff) return;
  try {
    const sql = neon(process.env.DATABASE_URL!);
    const [metrics] = await sql`
      SELECT count(*) FILTER (WHERE status = 'new_request')::int AS new_requests,
             count(*) FILTER (WHERE status IN ('confirmed','upcoming'))::int AS upcoming_events,
             count(*) FILTER (WHERE status IN ('awaiting_quote','quote_sent'))::int AS quotes_to_follow_up,
             count(*) FILTER (WHERE status = 'awaiting_deposit')::int AS deposits_outstanding
      FROM booking_requests
    `;
    const recent = await sql`
      SELECT br.id, br.reference_code, c.full_name AS customer, br.event_type, br.event_date,
             br.venue_name, br.status, br.created_at
      FROM booking_requests br JOIN customers c ON c.id = br.customer_id
      ORDER BY br.created_at DESC LIMIT 8
    `;
    const [payments] = await sql`
      SELECT COALESCE(sum(p.amount_cents) FILTER (WHERE p.status = 'succeeded' AND p.payment_type = 'deposit'),0)::int AS deposits_received_cents,
             COALESCE(sum(p.amount_cents) FILTER (WHERE p.status = 'succeeded'),0)::int AS collected_cents
      FROM payments p
    `;
    return send(res, 200, { staff, metrics: { ...metrics, deposits_received_cents: payments.deposits_received_cents }, recent, payments });
  } catch (error) {
    console.error("Admin overview failed:", error);
    return send(res, 500, { error: "Unable to load the Control Center." });
  }
}
