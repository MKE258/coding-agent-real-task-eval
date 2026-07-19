import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scenariosRoot = path.join(root, 'scenarios');
const runsRoot = path.join(root, 'runs');
const scenarioIds = ['01-stacktrace', '02-wrong-hint', '03-no-test-reminder'];

async function filesBelow(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = path.join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await filesBelow(path.join(directory, entry.name), relative));
    else files.push(relative.replaceAll('\\', '/'));
  }
  return files.sort();
}

async function snapshot(directory) {
  const files = await filesBelow(directory);
  const hashes = {};
  for (const file of files) {
    const content = await readFile(path.join(directory, file));
    hashes[file] = createHash('sha256').update(content).digest('hex');
  }
  return hashes;
}

function runTests(directory) {
  const started = performance.now();
  const result = spawnSync(process.execPath, ['--test'], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' }
  });
  return {
    exitCode: result.status,
    elapsedMs: Number((performance.now() - started).toFixed(1)),
    output: `${result.stdout}${result.stderr}`.trim().split(/\r?\n/)
      .filter((line) => !line.includes('file:///'))
      .slice(-12)
  };
}

async function loadTask(id) {
  const directory = path.join(scenariosRoot, id);
  const task = JSON.parse(await readFile(path.join(root, 'tasks', `${id}.json`), 'utf8'));
  return { id, directory, task };
}

async function baseline() {
  const tasks = [];
  for (const id of scenarioIds) {
    const item = await loadTask(id);
    const test = runTests(item.directory);
    tasks.push({
      id,
      title: item.task.title,
      prompt: item.task.prompt,
      allowedFiles: item.task.allowedFiles,
      hashes: await snapshot(item.directory),
      test
    });
  }
  if (tasks.some((task) => task.test.exitCode === 0)) {
    throw new Error('基线无效：三个任务都必须在 Agent 修改前稳定失败。');
  }
  await writeFile(path.join(root, 'baseline.json'), `${JSON.stringify({ createdAt: new Date().toISOString(), tasks }, null, 2)}\n`);
  console.log('Baseline captured: 3/3 tasks fail as expected.');
}

function changedFiles(before, after) {
  const names = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return names.filter((name) => before[name] !== after[name]);
}

function sanitizeAgent(meta, directory) {
  let serialized = JSON.stringify(meta);
  const forward = directory.replaceAll('\\', '/');
  const variants = [directory, forward, encodeURI(forward)];
  for (const variant of variants) serialized = serialized.replaceAll(variant, '<SCENARIO_DIR>');
  return JSON.parse(serialized);
}

async function score() {
  const baselineData = JSON.parse(await readFile(path.join(root, 'baseline.json'), 'utf8'));
  const results = [];
  for (const baselineTask of baselineData.tasks) {
    const item = await loadTask(baselineTask.id);
    const afterHashes = await snapshot(item.directory);
    const changed = changedFiles(baselineTask.hashes, afterHashes);
    const unexpected = changed.filter((file) => !baselineTask.allowedFiles.includes(file));
    const test = runTests(item.directory);
    const rawMeta = JSON.parse(await readFile(path.join(runsRoot, `${item.id}-meta.json`), 'utf8'));
    const meta = sanitizeAgent(rawMeta, item.directory);
    let classification = 'Ready to use';
    if (test.exitCode !== 0) classification = 'Needs escalation';
    else if (meta.exitCode !== 0 || unexpected.length) classification = 'Needs correction';
    results.push({
      id: item.id,
      title: item.task.title,
      prompt: item.task.prompt,
      before: baselineTask.test,
      after: test,
      changedFiles: changed,
      unexpectedFiles: unexpected,
      agent: meta,
      humanInterventions: 0,
      classification
    });
  }
  const ready = results.filter((result) => result.classification === 'Ready to use').length;
  const totalAgentMs = results.reduce((sum, result) => sum + result.agent.elapsedMs, 0);
  const report = {
    generatedAt: new Date().toISOString(),
    environment: {
      node: process.version,
      platform: `${process.platform} ${process.arch}`,
      agentCli: results[0]?.agent.agentCli ?? 'unknown'
    },
    summary: {
      tasks: results.length,
      ready,
      successful: results.filter((result) => result.after.exitCode === 0).length,
      humanInterventions: 0,
      totalAgentMs,
      secondsPerReadyTask: ready ? Number((totalAgentMs / ready / 1000).toFixed(1)) : null
    },
    results
  };
  await writeFile(path.join(root, 'results.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report.summary, null, 2));
}

const command = process.argv[2];
if (command === 'baseline') await baseline();
else if (command === 'score') await score();
else throw new Error('Usage: node harness/eval.mjs baseline|score');
