"use client";

import { useState, useEffect } from "react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { ChromePicker, ColorResult } from "react-color";

const DEFAULT_COLORS = [
  "#EF4444",
  "#F97316",
  "#F59E0B",
  "#EAB308",
  "#10B981",
  "#06B6D4",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#111827",
  "#6B7280",
  "#FFFFFF",
];

export function ColorPicker({
  value,
  onChange,
  size = 6,
}: {
  value?: string | null;
  onChange: (c: string) => void;
  size?: number;
}) {
  const [open, setOpen] = useState(false);
  const [temp, setTemp] = useState<string>(value || "#ffffffff");

  useEffect(() => {
    setTemp(value || "#ffffffff");
  }, [value]);

  const handleChromeChange = (c: ColorResult) => {
    setTemp(c.hex);
    onChange(c.hex);
  };

  const handlePresetClick = (c: string) => {
    setTemp(c);
    onChange(c);
    setOpen(false);
  };

  return (
    <div className="relative z-[9999]">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          onClick={(e) => e.stopPropagation()}
          className="outline-none"
        >
          <div
            className={cn(
              "rounded-full border cursor-pointer flex-shrink-0",
              `w-${size} h-${size}`
            )}
            style={{ backgroundColor: value || "#ffffffff" }}
            aria-label="Choose color"
          />
        </PopoverTrigger>

        <PopoverContent
          side="right"
          align="start"
          className="p-3 w-auto z-[99999] bg-white shadow-xl border rounded-xl"
        >
          {/* Preset Colors */}
          <div className="grid grid-cols-6 gap-2 mb-3">
            {DEFAULT_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => handlePresetClick(c)}
                className="w-6 h-6 rounded-full border"
                style={{ backgroundColor: c }}
                aria-label={`color-${c}`}
                title={c}
              />
            ))}
          </div>

          {/* ChromePicker */}
          <div className="mb-3">
            <ChromePicker
              color={temp}
              onChange={handleChromeChange}
              disableAlpha={true}
              styles={{
                default: {
                  picker: { boxShadow: "none" },
                },
              }}
            />
          </div>

          {/* Native color + Hex Input */}
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={temp}
              onChange={(e) => {
                setTemp(e.target.value);
                onChange(e.target.value);
              }}
              className="w-10 h-10 p-0 border rounded cursor-pointer"
            />
            <input
              type="text"
              value={temp}
              onChange={(e) => setTemp(e.target.value)}
              onBlur={() => {
                if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(temp)) {
                  onChange(temp);
                }
              }}
              className="border px-2 py-1 rounded text-sm w-full"
              placeholder="#000000"
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
