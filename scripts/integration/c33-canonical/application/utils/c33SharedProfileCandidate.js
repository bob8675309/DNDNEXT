// Explicit local-only shared Profile research switch. Commerce and stock
// still require their independent existing parent/writer gates.
export const c33SharedProfileCandidate = (() => {
  try {
    return process.env.NEXT_PUBLIC_C33_SHARED_PROFILE === "disposable" &&
      process.env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:54321";
  } catch (error) {
    if (error instanceof ReferenceError) return false;
    throw error;
  }
})();
