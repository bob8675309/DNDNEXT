// Next inlines these public variables. Standalone Forge browser bundles may
// have no process global and should retain the default production path.
function disposableProfileEnabled() {
  try {
    return process.env.NEXT_PUBLIC_C33_PROFILE_CANDIDATE === "disposable" &&
      process.env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:54321";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
}

export const c33ProfileCandidate = disposableProfileEnabled();
