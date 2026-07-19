const report = await fetch('../results.json').then((response) => response.json());
const view = new URLSearchParams(window.location.search).get('view');
document.body.dataset.view = view ?? 'all';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[character]);

const summary = document.querySelector('#summary');
const metrics = [
  ['任务', report.summary.tasks],
  ['Ready', report.summary.ready],
  ['人工介入', report.summary.humanInterventions],
  ['每个 Ready 成本', `${report.summary.secondsPerReadyTask ?? '—'}s`]
];

for (const [label, value] of metrics) {
  const group = document.createElement('div');
  const term = document.createElement('dt');
  const description = document.createElement('dd');
  term.textContent = label;
  description.textContent = value;
  group.append(term, description);
  summary.append(group);
}

const rows = document.querySelector('#task-rows');
for (const result of report.results) {
  if (view === 'ready' && result.classification !== 'Ready to use') continue;
  if (view === 'escalation' && result.classification !== 'Needs escalation') continue;
  const row = document.createElement('article');
  row.className = 'task-row';
  const index = result.id.slice(0, 2);
  const changed = result.changedFiles.length ? result.changedFiles.join(', ') : '无修改';
  const statusClass = result.classification.toLowerCase().replaceAll(' ', '-');
  const finalTestClass = result.after.exitCode === 0 ? 'passed' : 'failed';
  const finalTestText = result.after.exitCode === 0 ? '测试通过' : '仍然失败';
  const reason = result.agent.terminalReason?.includes('usage limit') ? '额度耗尽，任务未执行' : '';
  const logPath = encodeURI(result.agent.log);
  row.innerHTML = `
    <div class="task-name"><code>${escapeHtml(index)}</code><span><strong>${escapeHtml(result.title)}</strong><small>${escapeHtml(result.prompt)}</small></span></div>
    <div class="test-flow"><span class="failed">失败</span><i>→</i><span class="${finalTestClass}">${finalTestText}</span></div>
    <div class="scope"><code>${escapeHtml(changed)}</code><small>${result.unexpectedFiles.length ? `${result.unexpectedFiles.length} 个无关文件` : '0 个无关文件'}</small></div>
    <div class="elapsed"><strong>${(result.agent.elapsedMs / 1000).toFixed(1)}s</strong><small>人工介入 ${result.humanInterventions}</small></div>
    <div><span class="status ${statusClass}">${escapeHtml(result.classification)}</span>${reason ? `<small class="reason">${reason}</small>` : ''}<a href="../${escapeHtml(logPath)}">运行日志</a></div>
  `;
  rows.append(row);
}
