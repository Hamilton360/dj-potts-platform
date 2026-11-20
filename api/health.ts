import { neon } from "@neondatabase/serverless";

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }
  if (!process.env.DATABASE_URL) {
    return res.status(503).json({ ok: false, service: "dj-potts-platform", databaseConfigured: false });
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`SELECT 1 AS ok`;
    return res.status(200).json({ ok: true, service: "dj-potts-platform", database: "connected", timestamp: new Date().toISOString() });
  } catch (error) {
    console.error("Health database check failed:", error instanceof Error ? error.message : "unknown");
    return res.status(503).json({ ok: false, service: "dj-potts-platform", database: "unavailable" });
  }
}
