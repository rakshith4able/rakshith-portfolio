/**
 * A small, real implementation of the checks an API gateway runs.
 * The playground animates its results; nothing leaves the browser.
 */

export const QUOTA_LIMIT = 8;
export const QUOTA_WINDOW_MS = 60_000;
/** Spike arrest smooths traffic: one request per interval, no bursts. */
export const SPIKE_INTERVAL_MS = 500;

export const stations = [
  { id: "mtls", name: "mTLS", detail: "Is the client certificate trusted?" },
  {
    id: "spike",
    name: "Spike arrest",
    detail: "Are requests arriving too fast?",
  },
  { id: "oauth", name: "OAuth 2.0", detail: "Is the access token valid?" },
  { id: "quota", name: "Quota", detail: "Has this app used its allowance?" },
  { id: "target", name: "Backend", detail: "The service behind the gateway" },
] as const;

export type StationId = (typeof stations)[number]["id"];
export type TokenState = "valid" | "expired" | "missing";

export type GatewayState = {
  lastAccepted: number;
  quotaUsed: number;
  windowStart: number;
};

export type Verdict = {
  status: number;
  stoppedAt: StationId;
  message: string;
};

export const initialState = (): GatewayState => ({
  lastAccepted: -Infinity,
  quotaUsed: 0,
  windowStart: -Infinity,
});

export function evaluate(
  state: GatewayState,
  request: { certificate: boolean; token: TokenState; at: number },
): { verdict: Verdict; state: GatewayState } {
  const { certificate, token, at } = request;
  let next = state;
  const stop = (stoppedAt: StationId, status: number, message: string) => ({
    verdict: { stoppedAt, status, message },
    state: next,
  });

  if (!certificate) {
    return stop("mtls", 400, "No client certificate was sent");
  }
  if (at - state.lastAccepted < SPIKE_INTERVAL_MS) {
    return stop("spike", 429, "Too many requests at once");
  }
  next = { ...next, lastAccepted: at };

  if (token !== "valid") {
    return stop(
      "oauth",
      401,
      token === "expired" ? "Access token expired" : "Access token missing",
    );
  }

  if (at - next.windowStart >= QUOTA_WINDOW_MS) {
    next = { ...next, windowStart: at, quotaUsed: 0 };
  }
  if (next.quotaUsed >= QUOTA_LIMIT) {
    return stop("quota", 429, `Quota of ${QUOTA_LIMIT} per minute used up`);
  }
  next = { ...next, quotaUsed: next.quotaUsed + 1 };
  return stop("target", 200, "Delivered to the backend");
}
