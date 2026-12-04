// Until the coordinated reader/writer cutover is approved, the new mount
// requires both a disposable build and the exact local Supabase gateway.
export const c33ProfileCandidate =
  process.env.NEXT_PUBLIC_C33_PROFILE_CANDIDATE === "disposable" &&
  process.env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:54321";
