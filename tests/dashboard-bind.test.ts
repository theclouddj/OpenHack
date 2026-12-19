import { expect, test } from "bun:test";
import { dashboardHostname } from "../src/server/security";

test("the dashboard binds to loopback unless OPENHACK_BIND asks for all interfaces", () => {
  expect(dashboardHostname({})).toBe("127.0.0.1");
  expect(dashboardHostname({ OPENHACK_BIND: "127.0.0.1" })).toBe("127.0.0.1");
  expect(dashboardHostname({ OPENHACK_BIND: "0.0.0.0" })).toBe("0.0.0.0");
  expect(() => dashboardHostname({ OPENHACK_BIND: "localhost" })).toThrow("OPENHACK_BIND must be 127.0.0.1 or 0.0.0.0.");
});
