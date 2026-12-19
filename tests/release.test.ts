import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { version } from "../package.json";

test("this tree is the 0.1.0 release and ships an app Dockerfile", async () => {
  expect(version).toBe("0.1.0");
  const installer = await readFile(new URL("../install.sh", import.meta.url), "utf8");
  expect(installer).toContain("version=0.1.0");
  expect(installer).not.toContain("v2 or newer");
  const dockerfile = await readFile(new URL("../Dockerfile", import.meta.url), "utf8");
  expect(dockerfile).toContain("OPENHACK_BIND=0.0.0.0");
  expect(dockerfile).toContain('CMD ["dashboard", "--no-open", "--port", "6969"]');
  const releases = await readFile(new URL("../.github/workflows/linux-releases.yml", import.meta.url), "utf8");
  expect(releases).toContain("gh release create");
  expect(releases).toContain("OPENHACK_RELEASE_KEY");
  const image = await readFile(new URL("../.github/workflows/app-image.yml", import.meta.url), "utf8");
  expect(image).toContain("ghcr.io/theclouddj/openhack");
});
