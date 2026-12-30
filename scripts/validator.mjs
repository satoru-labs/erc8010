import { readFileSync, writeFileSync } from "node:fs";

const artifact = JSON.parse(
  readFileSync("contracts/out/SessionKeyValidator.sol/SessionKeyValidator.json", "utf8"),
);
const file = "lib/validator-bytecode.ts";
const expected = `// Generated from SessionKeyValidator.sol by npm run validator:sync.
export const validatorCode = "${artifact.deployedBytecode.object}";
`;
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== expected) {
    throw new Error("Browser VM bytecode is stale. Run npm run validator:sync.");
  }
} else {
  writeFileSync(file, expected);
}
