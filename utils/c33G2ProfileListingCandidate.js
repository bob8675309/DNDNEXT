import { c33ProfileCandidate } from "./c33ProfileCandidate.js";

// Local research only: require the existing exact-loopback Profile gate AND
// an explicit opt-in to the checked-in authoritative listing successor.
export const c33G2ProfileListingCandidate = c33ProfileCandidate &&
  process.env.NEXT_PUBLIC_C33_G2_PROFILE_LISTING === "disposable";
