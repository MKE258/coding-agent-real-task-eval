import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = process.argv[2];
if (!id) throw new Error('Usage: node harness/run-agent.mjs <scenario-id>');

const scenario = path.join(root, 'scenarios', id);
const runs = path.join(root, 'runs');
const task = JSON.parse(await readFile(path.join(root, 'tasks', `${id}.json`), 'utf8'));
const codexScript = path.join(process.env.APPDATA, 'npm', 'codex.ps1');
await mkdir(runs, { recursive: true });

const version = spawnSync('powershell.exe', [
  '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', codexScript, '--version'
], { encoding: 'utf8' });
const logPath = path.join(runs, `${id}.jsonl`);
const stderrPath = path.join(runs, `${id}.stderr.log`);
const output = createWriteStream(logPath);
const errors = createWriteStream(stderrPath);
const started = performance.now();

const child = spawn('powershell.exe', [
  '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', codexScript,
  'exec', '--skip-git-repo-check', '--ephemeral', '--json',
  '--ignore-user-config', '--ignore-rules',
  '--dangerously-bypass-approvals-and-sandbox',
  '--cd', scenario, task.prompt
], {
  cwd: scenario,
  env: process.env,
  stdio: ['ignore', 'pipe', 'pipe']
});

child.stdout.pipe(output);
child.stderr.pipe(errors);
const exitCode = await new Promise((resolve) => child.on('close', resolve));
output.end();
errors.end();

const elapsedMs = Number((performance.now() - started).toFixed(1));
const lines = (await readFile(logPath, 'utf8')).trim().split(/\r?\n/).filter(Boolean);
let usage = null;
let result = null;
let terminalReason = null;
for (const line of lines) {
  try {
    const event = JSON.parse(line);
    if (event.type === 'turn.completed') usage = event.usage ?? null;
    if (event.type === 'turn.failed') terminalReason = event.error?.message ?? 'turn.failed';
    if (event.type === 'item.completed' && event.item?.type === 'agent_message') result = event.item.text;
  } catch {}
}

await writeFile(path.join(runs, `${id}-meta.json`), `${JSON.stringify({
  id,
  exitCode,
  elapsedMs,
  eventCount: lines.length,
  usage,
  result,
  terminalReason,
  agentCli: version.stdout.trim(),
  log: `runs/${id}.jsonl`
}, null, 2)}\n`);

console.log(`${id}: exit=${exitCode}, elapsed=${(elapsedMs / 1000).toFixed(1)}s, events=${lines.length}`);
