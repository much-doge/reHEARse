/** Only application destinations can survive authentication. */
export function safeReturnTo(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length > 1000 ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\x00-\x20]/.test(value)
  )
    return "/dashboard";
  try {
    const url = new URL(value, "https://rehearse.invalid");
    if (
      url.origin !== "https://rehearse.invalid" ||
      !/^(?:\/|\/dashboard(?:\/learning-station)?|\/workshop|\/ladder(?:\/host)?|\/classroom|\/play|\/test-center(?:\/manage|\/teaching|\/scores|\/listening\/2000-10|\/diagnostic\/[a-z0-9-]+)?|\/learn\/[a-z0-9]+(?:-[a-z0-9]+)*|\/legacy(?:\/(?:workshop(?:\/join)?|ladder(?:\/host)?|classroom|play|learn\/[a-z0-9]+(?:-[a-z0-9]+)*))?)$/.test(
        url.pathname,
      )
    )
      return "/dashboard";
    const query = new URLSearchParams();
    const pin = url.searchParams.get("pin");
    if (
      pin &&
      /^\d{6}$/.test(pin) &&
      ["/workshop", "/ladder", "/ladder/host", "/classroom", "/play", "/legacy/workshop", "/legacy/workshop/join", "/legacy/ladder", "/legacy/ladder/host", "/legacy/classroom", "/legacy/play"].includes(url.pathname)
    )
      query.set("pin", pin);
    if (["/ladder", "/legacy/ladder"].includes(url.pathname) && url.searchParams.get("new") === "1")
      query.set("new", "1");
    const completed = url.searchParams.get("completed");
    if (url.pathname === "/legacy" && completed && /^[0-9a-f-]{36}$/i.test(completed))
      query.set("completed", completed);
    return url.pathname + (query.size ? `?${query}` : "");
  } catch {
    return "/dashboard";
  }
}
export function signInUrl(destination: unknown, expired = false): string {
  return `/login?${new URLSearchParams({ next: safeReturnTo(destination), ...(expired ? { reason: "expired" } : {}) })}`;
}
