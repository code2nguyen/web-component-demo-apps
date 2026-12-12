import { cpSync, rmSync } from "node:fs";
// Only the production client is counted by the benchmark bundle measurement.
rmSync("dist", { recursive: true, force: true });
cpSync("web/build/client", "dist", { recursive: true });
