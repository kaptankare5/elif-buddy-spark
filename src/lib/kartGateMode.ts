import type { ContentItem } from "@/data/types";
import type { AskMode } from "@/lib/askMode";

/** Racing gates for numbers and English letters ask the player to listen first. */
export function kartGateMode(
  selectedMode: AskMode,
  target: Pick<ContentItem, "id" | "value">,
): AskMode {
  if (
    typeof target.value === "number" ||
    target.id.startsWith("en-abc-") ||
    target.id.startsWith("en-snd-")
  ) return "klasik";
  return selectedMode;
}
