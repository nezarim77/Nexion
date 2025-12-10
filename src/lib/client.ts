// convex/client.ts
import { ConvexReactClient } from "convex/react";
import { useAuth } from "@clerk/nextjs";

const client = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export const convex = client;
