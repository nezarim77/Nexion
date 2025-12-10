"use node";

import { action } from "../_generated/server";
import { currentUser } from "@clerk/nextjs/server";

export const getUserId = action({
  handler: async () => {
    const user = await currentUser();
    if (!user) throw new Error("Not authenticated");
    return user.id;
  },
});
