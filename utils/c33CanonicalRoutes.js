import { c33ProfileCandidate } from "./c33ProfileCandidate.js";

// Keep the original reader-only Profile experiment independently reachable.
export const c33CanonicalRoutes = c33ProfileCandidate &&
  process.env.NEXT_PUBLIC_C33_CANONICAL_ROUTES === "disposable";
