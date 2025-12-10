"use client";

import { ReactNode } from "react";
import { ConvexProvider } from "convex/react";
import { ConvexReactClient } from "convex/react";
import { ClerkProvider } from "@clerk/nextjs";
import { useAuth } from "@clerk/nextjs";
import SyncConvexUser from "@/components/SyncConvexUser";
import { EdgeStoreProvider } from "@/lib/edgestore";
import { InitializeTemplates } from "@/app/initialize-templates";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

if (!convexUrl) {
  throw new Error("NEXT_PUBLIC_CONVEX_URL is not set");
}

// Initialize Convex client with Clerk auth integration
const convexClient = new ConvexReactClient(convexUrl);

// Setup auth to send Clerk JWT token to Convex
convexClient.setAuth(async () => {
  try {
    // Use Clerk's getToken to get the JWT
    // This will be called by ConvexProvider internally
    // Note: we need to get this from within the component context
    return null; // Will be overridden in ConvexProviderWithAuth
  } catch (error) {
    console.error("[Convex] Failed to setup auth:", error);
    return null;
  }
});

// Wrapper component that provides auth context
function ConvexProviderWithAuth({ children }: { children: ReactNode }) {
  const { getToken, isSignedIn } = useAuth();

  // Re-setup client with actual Clerk token getter
  convexClient.setAuth(async () => {
    try {
      if (!isSignedIn) {
        console.log("[Convex] User not signed in");
        return null;
      }

      // Prefer server-generated token (server can use Clerk server SDK and JWT template)
      try {
        const res = await fetch('/api/auth/getConvexToken', { method: 'GET', credentials: 'include' });
        if (res.ok) {
          const json = await res.json();
          const token = json?.token ?? null;
          if (token) {
            console.log('[Convex] ✓ Received token from /api/auth/getConvexToken (len=' + token.length + ')');
            return token;
          }
          console.warn('[Convex] /api/auth/getConvexToken returned no token:', json?.error ?? 'unknown');
        } else {
          console.warn('[Convex] /api/auth/getConvexToken responded', res.status);
        }
      } catch (e) {
        console.warn('[Convex] Failed to fetch /api/auth/getConvexToken:', e);
      }

      // Fallback: try client-side Clerk token acquisition
      try {
        let token = await getToken({ template: 'convex' });
        if (!token) {
          console.warn("[Convex] No 'convex' template token from client, trying default getToken()");
          token = await getToken();
        }
        if (token) {
          console.log('[Convex] ✓ Fallback: client getToken provided a token (len=' + token.length + ')');
          return token;
        }
        console.warn('[Convex] ✗ No token available from Clerk client getToken');
      } catch (err) {
        console.error('[Convex] Error while calling client getToken():', err);
      }

      return null;
    } catch (error) {
      console.error("[Convex] Failed to get token:", error);
      return null;
    }
  });

  return <ConvexProvider client={convexClient}>{children}</ConvexProvider>;
}

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <ConvexProviderWithAuth>
        <EdgeStoreProvider>
          <SyncConvexUser />
          <InitializeTemplates />
          {children}
        </EdgeStoreProvider>
      </ConvexProviderWithAuth>
    </ClerkProvider>
  );
}
