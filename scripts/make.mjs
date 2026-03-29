import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const idx = args.indexOf("--brief");
const brief = idx >= 0 ? args[idx + 1] : "brief.example.json";

const outIdx = args.indexOf("--out");
const out = outIdx >= 0 ? args[outIdx + 1] : "presupuesto.md";

const doBuild = args.includes("--build");

function run(cmd, cmdArgs) {
    const r = spawnSync(cmd, cmdArgs, { stdio: "inherit", shell: true });
    if (r.status !== 0) process.exit(r.status ?? 1);
}

run("npm", ["run", "generate", "--", "--brief", brief]);
run("npm", ["run", "generate-legal", "--", "--brief", brief]);
run("npm", ["run", "estimate", "--", "--brief", brief, "--out", out]);

if (doBuild) run("npm", ["run", "build"]);
