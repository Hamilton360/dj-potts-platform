import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";

const DEFAULT_AUTH_BASE = "https://ep-aged-wind-beefbjgk.neonauth.c-9.us-east-2.aws.neon.tech/djpotts/auth";
const authBase = (process.env.NEON_AUTH_BASE_URL || DEFAULT_AUTH_BASE).replace(/\/+$/, "");
const issuer = new URL(authBase).origin;
const jwks = createRemoteJWKSet(new URL(authBase + "/.well-known/jwks.json"));

export type StaffRole = "owner" | "manager" | "booking_coordinator" | "finance_staff" | "dj_staff";
export type StaffUser = { id: string; authUserId: string; displayName: string; role: StaffRole };

export async function requireStaff(req: any, res: any, allowedRoles?: StaffRole[]) {
  const header = req.headers.authorization || "";
  if (!header.toLowerCase().startsWith("bearer ")) {
    res.status(401).json({ error: "Sign in is required." });
    return null;
  }
  if (!process.env.DATABASE_URL) {
    res.status(503).json({ error: "The database connection is not configured." });
    return null;
  }
  try {
    const { payload } = await jwtVerify(header.slice(7), jwks, { issuer, algorithms: ["EdDSA"] });
    if (!payload.sub) throw new Error("Missing subject");
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`SELECT id, auth_user_id, display_name, role FROM staff_profiles WHERE auth_user_id = ${payload.sub} AND active = true LIMIT 1`;
    if (!rows.length) {
      res.status(403).json({ error: "Your account is signed in but has not been granted DJ AP staff access." });
      return null;
    }
    const staff = rows[0] as any;
    if (allowedRoles && !allowedRoles.includes(staff.role)) {
      res.status(403).json({ error: "Your staff role does not have permission to perform this action." });
      return null;
    }
    return { id: staff.id, authUserId: staff.auth_user_id, displayName: staff.display_name, role: staff.role } as StaffUser;
  } catch (error) {
    console.error("Admin authorization failed:", error instanceof Error ? error.message : "unknown");
    res.status(401).json({ error: "Your session is invalid or expired. Please sign in again." });
    return null;
  }
}

export function send(res: any, status: number, body: unknown) {
  return res.status(status).json(body);
}
