/** The address the visitor actually used. Behind a proxy (Codespaces, most hosts) request.url holds the internal one. */
export function requestOrigin(request: Request) {
  const host = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return new URL(request.url).origin;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() === "http" ? "http" : "https";
  return `${protocol}://${host}`;
}
