import { availableActions, type ActionId, type Conditions } from "./simulation";

/** A provider cannot invent resource deltas: only these checked game actions run. */
export function parseReactionOutput(
  content: string,
  world: Conditions,
): { text: string; action: ActionId } | null {
  try {
    const stripped = content
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    const value = JSON.parse(stripped);
    if (
      !value ||
      typeof value.text !== "string" ||
      !value.text.trim() ||
      value.text.length > 3000 ||
      !availableActions(world).includes(value.action)
    )
      return null;
    return { text: value.text.trim(), action: value.action };
  } catch {
    return null;
  }
}
