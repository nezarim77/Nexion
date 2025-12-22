import type { Metadata } from "next";
import Providers from "@/app/providers/ConvexClientProvider";
import { BoardCacheProvider } from "@/app/providers/BoardCacheProvider";

import "./globals.css";

export const metadata: Metadata = {
  title: "Nexion",
  description: "Kanban board with Next + Convex + Clerk",
  icons: {
    icon: "/N-dark.svg",
    shortcut: "/N-dark.svg",
    apple: "/N-dark.svg",
  },
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        <Providers>
          <BoardCacheProvider>
            {children}
          </BoardCacheProvider>
        </Providers>
      </body>
    </html>
  );
}
