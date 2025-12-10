// convex/utils/auth.ts
import { jwtDecode } from "jwt-decode";

/**
 * Extract user ID from Clerk JWT token
 * Uses jwt-decode which is lightweight and browser-safe
 */
export function getUserIdFromToken(token: string | null): string | null {
  if (!token) {
    return null;
  }

  try {
    // Decode without verification (Convex should validate the token)
    const decoded = jwtDecode(token) as any;
    
    if (!decoded) {
      return null;
    }

    // Clerk JWT has 'sub' claim with format "user_xxxxx"
    const userId = decoded.sub || decoded.userId;
    
    if (!userId) {
      return null;
    }
    
    return userId;
  } catch (error) {
    return null;
  }
}
