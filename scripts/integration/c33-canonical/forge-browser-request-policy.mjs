// Test-harness classification only; never authorize a new external request.
// The URL origin "null" is not evidence of local safety: file:, foreign
// extension:, and opaque blob: URLs must remain unexpected. Inline data and
// about:blank cannot fetch a remote URL themselves and are still intercepted.
export function classifyForgeBrowserRequest(rawUrl, resourceType, localOrigins) {
  const url = new URL(rawUrl);
  if (localOrigins.includes(url.origin)) return { action: "continue" };
  if (url.origin === "https://cdn.jsdelivr.net" &&
      url.pathname.startsWith("/npm/bootstrap@5.3.2/dist/")) return { action: "abort-bootstrap" };
  if (url.protocol === "data:" || url.href === "about:blank") {
    return { action: "abort-inline", protocol: url.protocol, resourceType };
  }
  // Never record the full URL, path, query, inline payload or credentials.
  return { action: "abort-unexpected", protocol: url.protocol, origin: url.origin, resourceType };
}
