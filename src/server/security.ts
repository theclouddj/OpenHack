import { timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "openhack_session";

/** Loopback by default. The container image sets OPENHACK_BIND=0.0.0.0 so a published port can reach it. */
export function dashboardHostname(env: NodeJS.ProcessEnv = process.env): "127.0.0.1" | "0.0.0.0" {
  const bind = env.OPENHACK_BIND?.trim();
  if (!bind || bind === "127.0.0.1") return "127.0.0.1";
  if (bind === "0.0.0.0") return "0.0.0.0";
  throw new Error("OPENHACK_BIND must be 127.0.0.1 or 0.0.0.0.");
}

export function tokensEqual(supplied: string, expected: string): boolean {
  const left = Buffer.from(supplied);
  const right = Buffer.from(expected);
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}

export function cookieValue(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    const cut = trimmed.indexOf("=");
    if (cut > 0 && trimmed.slice(0, cut) === name) return trimmed.slice(cut + 1);
  }
  return undefined;
}

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/`;
}

/** Production dashboards require the instance token. Tests that start without lifecycle stay open. */
export function sessionRequestError(request: Request, token: string | undefined): string | undefined {
  if (!token) return undefined;
  const header = request.headers.get("x-openhack-token") ?? "";
  const cookie = cookieValue(request.headers.get("cookie"), SESSION_COOKIE) ?? "";
  if (tokensEqual(header, token) || tokensEqual(cookie, token)) return undefined;
  return "Open OpenHack from the terminal so this browser can use the dashboard.";
}

/** Only the dashboard served by this loopback process may issue browser requests. */
export function localRequestError(request: Request, port: number, devOrigins: readonly string[] = []): string | undefined {
  const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  if (port === 80) {
    hosts.add("127.0.0.1");
    hosts.add("localhost");
  }
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (!hosts.has(host.toLowerCase())) return "This dashboard only accepts requests addressed to localhost.";

  const origin = request.headers.get("origin");
  if (origin && ![...hosts].some(value => origin === `http://${value}`) && !devOrigins.includes(origin)) {
    return "Requests from another website are not allowed.";
  }
  if (request.headers.get("sec-fetch-site") === "cross-site" && !(origin && devOrigins.includes(origin))) {
    return "Requests from another website are not allowed.";
  }
  return undefined;
}

export function mutationRequestError(request: Request): string | undefined {
  if (request.headers.get("x-openhack-client") !== "dashboard") {
    return "The X-OpenHack-Client dashboard header is required.";
  }
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return "Use application/json for dashboard changes.";
  }
  return undefined;
}

export const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
} satisfies Record<string, string>;
