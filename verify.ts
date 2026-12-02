import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { TextDecoder } from "node:util";
import { entry } from "./line.ts";

const mainPath = fileURLToPath(new URL("./main.ts", import.meta.url));

function runMain(cwd?: string) {
  const result = spawnSync(process.execPath, [mainPath], { cwd, stdio: "inherit" });
  assert.equal(result.error, undefined, "failed to spawn main.ts");
  assert.equal(result.status, 0, "main.ts failed");
}

function sha256(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}

runMain();
const firstBytes = await readFile("/output/entry.txt");
const firstHash = sha256(firstBytes);

runMain();
const secondBytes = await readFile("/output/entry.txt");
const secondHash = sha256(secondBytes);
assert.equal(secondHash, firstHash, "running main.ts twice must produce identical output");

runMain("/");
const bytes = await readFile("/output/entry.txt");
const actual = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);

assert.ok(actual.length >= 1 && actual.length <= 140, "entry length must be 1-140 characters");
const characterCount = [...actual].length;
assert.ok(characterCount >= 1 && characterCount <= 140, "entry must have 1-140 Unicode code points");
assert.ok(!/[\r\n]/.test(actual), "entry must be a single line");
assert.ok(actual.trim().length > 0, "entry must not be only whitespace");
assert.ok(!actual.endsWith("\n") && !actual.endsWith("\r"), "entry must have no trailing newline");
assert.equal(actual, entry, "written entry must match line.ts exactly");

console.log(`SHA-256: ${secondHash}`);
console.log(`PASS (${characterCount} characters)`);
