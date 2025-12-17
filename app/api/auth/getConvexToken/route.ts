import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = auth();
    
    // Check if user is authenticated
    if (!session.userId) {
      return NextResponse.json(
        { token: null, userId: null, error: "Not authenticated" },
        { status: 401 }
      );
    }

    // Try to get JWT token with "convex" template first
    let token: string | null = null;
    
    try {
      token = await session.getToken({ template: "convex" });
    } catch (e) {
      // If "convex" template doesn't exist, try with default template
      console.warn("Convex template not found, using default template:", e);
      try {
        token = await session.getToken();
      } catch (defaultError) {
        console.error("Failed to get default token:", defaultError);
      }
    }

    if (!token) {
      return NextResponse.json(
        { token: null, userId: session.userId, error: "Failed to generate token" },
        { status: 500 }
      );
    }

    // Development helper: decode JWT payload and log claims so we can confirm
    // the token contains the expected `sub` (subject), `iss` (issuer), and
    // `aud` (audience/application id). We only include claims in the JSON
    // response when not in production to avoid leaking tokens in production.
    let claims: any = null;
    try {
      if (process.env.NODE_ENV !== "production") {
        const parts = token.split(".");
        if (parts.length >= 2) {
          const payload = parts[1];
          // base64url -> base64
          const padded = payload.replace(/-/g, "+").replace(/_/g, "/") +
            "==".slice((2 - payload.length * 3) & 3);
          const decoded = Buffer.from(padded, "base64").toString("utf8");
          try {
            claims = JSON.parse(decoded);
          } catch (e) {
            console.warn('Failed to parse JWT payload JSON', e);
            claims = decoded;
          }
          console.log('[getConvexToken] Decoded JWT claims:', claims);
        }
      }
    } catch (e) {
      console.warn('[getConvexToken] Error decoding token:', e);
    }

    const payloadResp: any = { token, userId: session.userId };
    if (process.env.NODE_ENV !== "production") payloadResp.claims = claims;

    return NextResponse.json(payloadResp, { status: 200 });
  } catch (error) {
    console.error("Error in getConvexToken:", error);
    return NextResponse.json(
      { token: null, userId: null, error: "Internal server error" },
      { status: 500 }
    );
  }
}
