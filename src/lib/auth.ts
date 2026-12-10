import { createInternalNeonAuth } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

const authUrl: string = (import.meta as any).env?.VITE_NEON_AUTH_URL
  || "https://ep-aged-wind-beefbjgk.neonauth.c-9.us-east-2.aws.neon.tech/djpotts/auth";

const neonAuth = createInternalNeonAuth(authUrl, { adapter: BetterAuthReactAdapter() });

export const authClient = neonAuth.adapter;
export const getStaffAccessToken = () => neonAuth.getJWTToken();

