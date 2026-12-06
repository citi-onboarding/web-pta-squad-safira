import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The type scale sizes (DESIGN.md) are font sizes, not text colors, so a
// text color next to them must not remove them.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["title-1", "title-2", "title-3", "body", "caption"] },
      ],
    },
  },
});

// Merges class names and lets the last Tailwind class win on conflicts.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
