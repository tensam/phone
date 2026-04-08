// Legacy sync wrapper kept for server components that can't await.
// New code should import directly from `./pipeline/translate`.

export {
  translate as translateAsync,
  mockTranslate,
  estimatedLatencyMs,
} from "./pipeline/translate";

/**
 * Synchronous fallback: returns the deterministic mock translation. Useful
 * for places that need to render an offline string immediately (e.g. seed
 * data, SSR snapshots).
 */
export function translate(text: string, target: string): string {
  // Re-exported as a named alias so existing imports keep working.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { mockTranslate } = require("./pipeline/translate") as typeof import("./pipeline/translate");
  return mockTranslate(text, target);
}
