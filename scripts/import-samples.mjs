import { readFile, rename, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createContext, runInContext } from 'node:vm';

const sourcePath = process.argv[2];
if (!sourcePath) {
  console.error('用法：npm run import:samples -- 样本文件.txt');
  process.exit(1);
}

try {
  const input = (await readFile(sourcePath, 'utf8')).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const detail = input.split(/^五、岗位样本明细\s*$/m)[1]?.split(/^六、/m)[0] || input;
  const blocks = [...detail.matchAll(/^(JD-\d{2}) .+\n字段\t内容\n(?:[^\t\n]+\t[^\n]*(?:\n|$))+/gm)];
  if (!blocks.length) throw new Error('未找到以 JD-01 等编号开头、包含制表符表头的岗位明细');
  const declaredCount = Number(input.match(/样本量\s*[：:]\s*(\d+)/)?.[1] || 0);
  if (declaredCount && blocks.length !== declaredCount) throw new Error(`文档声明 ${declaredCount} 条，读取到 ${blocks.length} 条`);
  const context = createContext({
    lines: value => value.split(/\n/).map(line => line.trim()).filter(Boolean),
    validDate: value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
      && new Date(value).toISOString().slice(0, 10) === value,
    safeUrl: value => {
      try {
        const link = new URL(value);
        return ['http:', 'https:'].includes(link.protocol) && !link.username && !link.password ? link.href : '';
      } catch { return ''; }
    },
  });
  const analysisSource = await readFile(new URL('../dist/analysis.js', import.meta.url), 'utf8');
  const parse = runInContext(analysisSource + '\nAnalysis.jd', context);
  const jobs = blocks.map(([block, id]) => {
    const jd_text = block.trim();
    return { id, ...parse({ raw: jd_text }), jd_text };
  }).sort((a, b) => a.id.localeCompare(b.id));
  if (new Set(jobs.map(job => job.id)).size !== jobs.length || jobs.some(job => !job.company || !job.title)) {
    throw new Error('样本编号重复或缺少公司、岗位名称');
  }
  const collectedOn = input.match(/数据采集日期\s*[：:]\s*(\d{4}-\d{2}-\d{2})/)?.[1] || '';
  const heading = input.split('\n').find(line => line.trim())?.trim() || '';
  const collection = 'local-' + createHash('sha256').update(heading + '|' + collectedOn).digest('hex').slice(0, 16);
  const destination = new URL('../dist/jd-samples.local.js', import.meta.url);
  const pending = new URL('../dist/jd-samples.local.js.tmp', import.meta.url);
  await writeFile(pending, "'use strict';\n\nconst JD_SAMPLES = " + JSON.stringify({ collection, collectedOn, jobs }, null, 2) + ';\n');
  await rename(pending, destination);
  console.log(`本地 JD 样本库已更新，共 ${jobs.length} 条。`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
