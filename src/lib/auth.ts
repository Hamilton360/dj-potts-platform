import { createInternalNeonAuth } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

const neonAuth = createInternalNeonAuth(
  "https://ep-aged-wind-beefbjgk.neonauth.c-9.us-east-2.aws.neon.tech/djpotts/auth",
  { adapter: BetterAuthReactAdapter() }
);

export const authClient = neonAuth.adapter;
export const getStaffAccessToken = () => neonAuth.getJWTToken();

