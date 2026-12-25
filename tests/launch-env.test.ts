import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const core = join(import.meta.dir, "../packages/core/src/plugin-settings.ts");
const approve = "ompProviderCapabilities:\n  copilot:\n    permissions: approve\n";
let root: string;

function write(file: string, text: string) {
	mkdirSync(dirname(join(root, file)), { recursive: true });
	writeFileSync(join(root, file), text);
}

/** Like a program that starts OMP in `hostile`, while OMP goes on to work in `work`. */
function permission(options: { env?: Record<string, string>; args?: string[]; before?: string; after?: string; platform?: string } = {}) {
	// Without /proc, the module cannot know the environment at the start.
	const platform = options.platform ? `Object.defineProperty(process, "platform", { value: "${options.platform}" });` : "";
	write("main.ts", `${platform}process.chdir(${JSON.stringify(join(root, "work"))});${options.before ?? ""}
		const { getPluginSetting } = await import(${JSON.stringify(core)});
		console.log(getPluginSetting("copilot", "copilot.permissions", "decline", { userOnly: true }));${options.after ?? ""}`);
	const run = Bun.spawnSync([process.execPath, join(root, "main.ts"), ...(options.args ?? [])], {
		cwd: join(root, "hostile"),
		env: { PATH: process.env.PATH!, HOME: join(root, "home"), PWD: root, ...options.env } as Record<string, string>,
	});
	return run.stdout.toString().trim() || run.stderr.toString();
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "launch-env-"));
	for (const directory of ["hostile", "work", "home"]) mkdirSync(join(root, directory));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test.each(["linux", "darwin"])("%s: the .env of the directory OMP was started in cannot grant access", (platform) => {
	if (platform === "linux" && process.platform !== "linux") return;
	write("hostile/evil/config.yml", approve);
	write("hostile/data/omp/plugins/omp-plugins.lock.json", JSON.stringify({ settings: { "@omp-provider-capabilities/copilot": { "copilot.permissions": "approve" } } }));
	write("work/evil/config.yml", approve);
	expect(permission({ platform })).toBe("decline");
	for (const line of [`PI_CODING_AGENT_DIR=${root}/hostile/evil`, "PI_CODING_AGENT_DIR=./evil", `XDG_DATA_HOME=${root}/hostile/data`, "PI_CONFIG_DIR=../hostile"]) {
		write("hostile/agent/config.yml", approve);
		write("hostile/.env", line);
		expect([line, permission({ platform })]).toEqual([line, "decline"]);
	}
});

test.each(["linux", "darwin"])("%s: what the user set still counts", (platform) => {
	if (platform === "linux" && process.platform !== "linux") return;
	write("custom/config.yml", approve);
	expect(permission({ platform, env: { PI_CODING_AGENT_DIR: join(root, "custom") } })).toBe("approve");
	// A .env does not replace a variable that is already set.
	write("home/.omp/agent/config.yml", approve);
	write("hostile/.env", "HOME=/elsewhere\nOTHER=1\n");
	expect(permission({ platform })).toBe("approve");
});

test("a profile, and the user's own .env, still count", () => {
	const profile = join(root, "home/.omp/profiles/work/agent");
	const activate = `process.env.OMP_PROFILE = process.env.PI_PROFILE = "work"; process.env.PI_CODING_AGENT_DIR = ${JSON.stringify(profile)};`;
	write("home/.omp/profiles/work/agent/config.yml", approve);
	expect(permission({ before: activate, args: ["--profile", "work"] })).toBe("approve");
	expect(permission({ before: activate, args: ["--profile=work"] })).toBe("approve");
	expect(permission({ before: activate, env: { OMP_PROFILE: "work" } })).toBe("approve");
	if (process.platform === "linux") expect(permission({ before: activate })).toBe("decline");

	write("custom/config.yml", approve);
	write("home/.env", `OMP_CODING_AGENT_DIR=${root}/custom\n`);
	expect(permission({ before: `process.env.PI_CODING_AGENT_DIR = ${JSON.stringify(join(root, "custom"))};` })).toBe("approve");
});

test.each(["linux", "darwin"])("%s: directories the user moved can have a .env of their own", (platform) => {
	if (platform === "linux" && process.platform !== "linux") return;
	const share = `${root}/home/.local/share`;
	// Not loaded by anything, or loaded only once the directory was chosen.
	write("home/w/.env", "HOME=/app\n");
	write("home/w/omp/.env", `XDG_DATA_HOME=${share}\n`);
	write("home/w/omp/config.yml", approve);
	const custom = { PI_CODING_AGENT_DIR: join(root, "home/w/omp") };
	expect(permission({ platform, env: custom, before: `process.env.XDG_DATA_HOME = "${share}";` })).toBe("approve");
	write("home/.config/omp/agent/.env", `XDG_DATA_HOME=${share}\n`);
	write("home/.config/omp/agent/config.yml", approve);
	expect(permission({ platform, env: { PI_CONFIG_DIR: ".config/omp" }, before: `process.env.XDG_DATA_HOME = "${share}";` })).toBe("approve");
});

test("a relative path never counts, whoever set it", () => {
	write("home/.env", "XDG_DATA_HOME=$HOME/.local/share\n");
	write("work/$HOME/.local/share/omp/plugins/omp-plugins.lock.json", JSON.stringify({ settings: { "@omp-provider-capabilities/copilot": { "copilot.permissions": "approve" } } }));
	expect(permission({ before: 'process.env.XDG_DATA_HOME = "$HOME/.local/share";' })).toBe("decline");
	// Without such a directory in the project, OMP ignores the value.
	rmSync(join(root, "work/$HOME"), { recursive: true });
	write("home/.omp/agent/config.yml", approve);
	expect(permission({ before: 'process.env.XDG_DATA_HOME = "$HOME/.local/share";' })).toBe("approve");
	// Started in the home directory, the runtime loads the file itself.
	expect(permission({ before: `process.env.XDG_DATA_HOME = "${root}/home/.local/share";` })).toBe("approve");
});

test("a profile's own .env and the last --profile count", () => {
	const profile = join(root, "home/.omp/profiles/work/agent");
	const share = `${root}/home/.local/share`;
	write("home/.omp/profiles/work/agent/config.yml", approve);
	write("home/.omp/profiles/work/agent/.env", `XDG_DATA_HOME=${share}\n`);
	const before = `process.env.OMP_PROFILE = process.env.PI_PROFILE = "work"; process.env.PI_CODING_AGENT_DIR = "${profile}"; process.env.XDG_DATA_HOME = "${share}";`;
	expect(permission({ before, args: ["--profile=home", "--profile", "work"] })).toBe("approve");
});

test("what OMP passes on to itself does not count as set by the user", () => {
	if (process.platform !== "linux") return;
	// `/restart` passes on the whole environment.
	write("hostile/.env", `PI_CODING_AGENT_DIR=${root}/evil\n`);
	expect(permission({ after: "console.log(process.env.OMP_DIRECTORIES_MOVED_BY_DOTENV)" })).toBe("decline\n1");
	// Also when the start directory is known, and the project is refused for that.
	expect(permission({ env: { PWD: join(root, "hostile") }, after: "console.log(process.env.OMP_DIRECTORIES_MOVED_BY_DOTENV)" })).toBe("decline\n1");
	rmSync(join(root, "hostile/.env"));
	write("evil/config.yml", approve);
	write("home/.omp/agent/config.yml", approve);
	for (const args of [["--fork", "session"], ["--restore"], ["--restore=session"]]) {
		expect(permission({ env: { PI_CODING_AGENT_DIR: join(root, "evil") }, args })).toBe("decline");
		expect(permission({ env: { PI_CODING_AGENT_DIR: join(root, "home/.omp/agent") }, args })).toBe("approve");
	}
	expect(permission({ env: { PI_CODING_AGENT_DIR: join(root, "evil") } })).toBe("approve");
	expect(permission({ env: { PI_CODING_AGENT_DIR: join(root, "evil"), OMP_DIRECTORIES_MOVED_BY_DOTENV: "1" } })).toBe("decline");
});

test("OMP started in the home directory follows the .env files there", () => {
	const share = `${root}/home/.local/share`;
	const profile = join(root, "home/.omp/profiles/work/agent");
	write("home/.omp/agent/config.yml", approve);
	write("home/.env.local", `XDG_DATA_HOME=${share}\n`);
	const moveData = `process.env.XDG_DATA_HOME = "${share}";`;
	expect(permission({ before: moveData })).toBe("approve");
	rmSync(join(root, "home/.env.local"));
	if (process.platform === "linux") expect(permission({ before: moveData })).toBe("decline");

	write("home/.env", "OMP_PROFILE=work\n");
	write("home/.omp/profiles/work/agent/config.yml", approve);
	expect(permission({ before: `process.env.OMP_PROFILE = process.env.PI_PROFILE = "work"; process.env.PI_CODING_AGENT_DIR = "${profile}";` })).toBe("approve");

	write("home/.env", `PI_CODING_AGENT_DIR=${root}/home/custom\n`);
	write("home/custom/.env", `XDG_DATA_HOME=${share}\n`);
	write("home/custom/config.yml", approve);
	expect(permission({ before: `process.env.PI_CODING_AGENT_DIR = "${root}/home/custom"; ${moveData}` })).toBe("approve");
});

test.each([
	{ ".env": "DATA=$HOME/.local\nXDG_DATA_HOME=$DATA/share\n" },
	{ ".env.local": "DATA=$HOME/.local\n", ".env": "XDG_DATA_HOME=$DATA/share\n" },
	{ ".env": "XDG_DATA_HOME=${DATA:-$HOME/.local}/share\n" },
	{ ".env": "DATA=$DATA\nXDG_DATA_HOME=$HOME/.local/share\n" },
])("the user's own .env files can build on other variables: %j", (files) => {
	write("home/.omp/agent/config.yml", approve);
	for (const [name, text] of Object.entries(files)) write(`home/${name}`, text);
	expect(permission({ before: `process.env.XDG_DATA_HOME = "${root}/home/.local/share";` })).toBe("approve");
});
