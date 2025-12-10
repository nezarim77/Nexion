"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Avatar({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "relative flex h-12 w-12 shrink-0 overflow-hidden rounded-full",
        className
      )}
      {...props}
    />
  );
}

export function AvatarImage({
  className,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  return (
    <img
      className={cn("h-full w-full object-cover", className)}
      {...props}
    />
  );
}

export function AvatarFallback({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "flex h-full w-full items-center justify-center rounded-full bg-gray-200 text-gray-600 text-sm font-medium",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function AvatarStatus({
  status = "online",
}: {
  status?: "online" | "offline" | "busy" | "idle";
}) {
  const color = {
    online: "bg-green-500",
    offline: "bg-gray-400",
    busy: "bg-red-500",
    idle: "bg-yellow-400",
  }[status];

  return (
    <span
      className={cn(
        "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white",
        color
      )}
    />
  );
}
