import { neon } from "@neondatabase/serverless";
import { requireStaff, send } from "../_lib/admin-auth";

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed." });
  const staff = await requireStaff(req, res, ["owner","manager","booking_coordinator"]);
  if (!staff) return;
  try {
    const sql = neon(process.env.DATABASE_URL!);
    const customers = await sql`
      SELECT c.id, c.full_name, c.email, c.phone, c.created_at,
             count(br.id)::int AS booking_count, max(br.event_date) AS latest_event
      FROM customers c LEFT JOIN booking_requests br ON br.customer_id = c.id
      GROUP BY c.id ORDER BY c.created_at DESC LIMIT 250
    `;
    return send(res, 200, { customers });
  } catch (error) {
    console.error("Admin customers read failed:", error);
    return send(res, 500, { error: "Unable to load customers." });
  }
}
