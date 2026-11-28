'use strict';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const arr = value => Array.isArray(value) ? value : [];
const lines = value => String(value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
const split = value => String(value || '').split(/[，,]/).map(part => part.trim()).filter(Boolean);
const now = () => new Date().toISOString();
const fmt = value => value && Number.isFinite(Date.parse(value))
  ? esc(new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short', hour12: false }).format(new Date(value)))
  : '—';
const STATUS = ['待投递', '已投递', '笔试', '面试', '等待结果', '已结束', '已归档'];
const PRIOS = ['高', '中', '低'];
const DIRECTIONS = ['内容运营', '市场营销', '产品经理', '数据分析', '技术研发', '设计', '人力资源', '其他'];
const KIND_LABEL = { original: '原版（只读）', direction: '方向基础版', job: '岗位定制版', sent: '实际投递版' };
const K_TYPES = ['面经', '课程', '案例', '练习题', '复盘结论', '优质回答', '知识笔记'];
const ROUNDS = ['一面', '二面', '三面', 'HR 面', '笔试', '其他'];
const TYPES = ['实习', '校招', '社招'];
const RESULTS = ['未知', '等待中', '进入下一轮', '通过', '未通过'];
const PAGES = {
  home: ['工作台', 'layout-dashboard'], jobs: ['岗位库', 'briefcase'], samples: ['JD 样本库', 'files'],
  resumes: ['简历中心', 'file-text'], interviews: ['面试复盘', 'messages-square'],
  knowledge: ['求职知识库', 'library'], profile: ['个人档案', 'user-round'], settings: ['本地数据', 'settings'],
  job: ['岗位详情', ''], sample: ['JD 样本详情', ''], prep: ['面试准备', ''], interview: ['复盘详情', ''],
};
const PAGE_SUBTITLES = {
  home: '集中查看截止、面试和下一步，先完成今天最重要的行动。',
  jobs: '收集、筛选和比较岗位，持续记录投递状态与下一步。',
  samples: '用虚构 JD 测试解析、匹配与完整求职流程，不影响个人岗位。',
  resumes: '保留原版，围绕方向和岗位生成独立修订与投递版本。',
  interviews: '记录真实问题与回答，将反馈转成下一轮可复用的准备。',
  knowledge: '沉淀面经、练习与优质回答，在准备相似岗位时直接复用。',
  profile: '维护教育、经历、技能和意向，为岗位匹配提供可靠依据。',
  settings: '管理当前浏览器中的数据、JSON 备份和本机分析方式。',
  job: '核对岗位要求、匹配证据与投递进度。',
  sample: '核对样本字段，或将它复制为可编辑的测试岗位。',
  prep: '把岗位缺口、简历与知识条目转成可执行的准备清单。',
  interview: '沿着记录、提取、评估与沉淀完成一次完整复盘。',
};

/* Lucide icons，内嵌路径以保证本地离线使用。 */
const ICON_PATHS = {
  'layout-dashboard': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  files: '<path d="M15 2H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2Z"/><path d="M8 22h10a2 2 0 0 0 2-2V7"/><path d="M8 7h5M8 11h5M8 15h3"/>',
  'file-text': '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h8M8 9h2"/>',
  'messages-square': '<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>',
  library: '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
  'user-round': '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

const isDemo = new URLSearchParams(location.search).get('demo') === '1';
const workspaceStorage = isDemo ? Store.DEMO_KEY : Store.KEY;
const workspaceLabel = isDemo ? '演示工作区' : '个人工作区';

let S;
const UI = { page: 'home', param: '', jobForResume: '', filter: {}, sampleFilter: {}, kfilter: {}, context: 0, modelOptions: [] };
const dialog = $('modal-root');
const jobById = id => S.jobs.find(job => job.id === String(id));
const ordered = data => {
  for (const table of ['jobs', 'resumes', 'interviews', 'knowledge']) {
    data[table].sort((a, b) => (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || ''));
  }
  return data;
};

function today() {
  const date = new Date();
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

function validDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === text;
}

function safeUrl(value) {
  try {
    const url = new URL(value || '');
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {}
  return '';
}

function linkValue(value) {
  const trimmed = (value || '').trim();
  if (trimmed && !safeUrl(trimmed)) throw new Error('链接须为有效的 http:// 或 https:// 地址');
  return trimmed;
}

function buildApplyUrl(job) {
  return safeUrl(job.apply_url) || safeUrl(job.source_link)
    || (!isDemo && !job.sample_id && (job.company || job.title) ? 'https://www.zhipin.com/web/geek/job?query=' + encodeURIComponent([job.company, job.title].filter(Boolean).join(' ')) : '');
}

function toast(message, error = false) {
  const el = $('toast');
  el.textContent = message;
  el.className = error ? 'show err' : 'show';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.className = ''; }, 3800);
}

function recordById(data, table, id) {
  const row = data[table].find(item => item.id === id);
  if (!row) throw new Error('此记录已不存在');
  return row;
}

function insert(data, table, fields) {
  const timestamp = now();
  const row = { ...fields, id: crypto.randomUUID(), created_at: timestamp, updated_at: timestamp };
  data[table].push(row);
  return row;
}

function update(data, table, id, patch) {
  const row = recordById(data, table, id);
  return Object.assign(row, patch, { updated_at: now() });
}

function withWorkspaceLock(change) {
  return navigator.locks ? navigator.locks.request(workspaceStorage, change) : Promise.resolve().then(change);
}

function readWorkspace() {
  return Store.read(workspaceStorage, isDemo ? () => Store.write(DemoData.create(), workspaceStorage) : undefined);
}

function mutate(change) {
  return withWorkspaceLock(() => {
    const data = readWorkspace();
    const result = change(data);
    S = ordered(Store.write(data, workspaceStorage));
    return result;
  });
}

function replaceWorkspace(data) {
  return withWorkspaceLock(() => { S = ordered(Store.write(data, workspaceStorage)); });
}

function switchWorkspace() {
  const url = new URL(location.href);
  if (isDemo) url.searchParams.delete('demo');
  else url.searchParams.set('demo', '1');
  url.hash = '';
  location.assign(url.href);
}

function workspaceButton() {
  return button(isDemo ? '返回个人工作区' : '打开演示工作区', 'switch-workspace', '', 'sm');
}

function options(values, selected, emptyLabel = '') {
  return values.map(value => `<option value="${esc(value)}" ${selected === value ? 'selected' : ''}>${esc(value || emptyLabel)}</option>`).join('');
}

function field(label, name, value = '', config = {}) {
  const { type = 'text', choices, required = false, placeholder = '', rows = 4, extra = '' } = config;
  const attrs = `name="${esc(name)}" ${required ? 'required' : ''} ${extra}`;
  let input = `<input ${attrs} type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}">`;
  if (type === 'textarea') input = `<textarea ${attrs} rows="${rows}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
  if (choices !== undefined) input = `<select ${attrs}>${choices}</select>`;
  return `<label class="field"><span>${esc(label)}</span>${input}</label>`;
}

function button(label, action, id = '', style = '') {
  return `<button type="button" class="btn ${style}" data-act="${action}" ${id ? `data-id="${esc(id)}"` : ''}>${esc(label)}</button>`;
}

function submit(label, action, style = 'primary') {
  return `<button type="submit" class="btn ${style}" data-submit="${action}">${esc(label)}</button>`;
}

function openModal(title, body, foot = '', wide = false, state = null) {
  UI.context++;
  UI.modalState = state;
  dialog.className = wide ? 'wide' : '';
  dialog.innerHTML = `<form><div class="modal-head"><h2 id="modal-title">${esc(title)}</h2>
    <button type="button" class="x" data-act="modal-close" aria-label="关闭">×</button></div>
    <div class="modal-body">${body}<p class="form-error" role="alert" hidden></p></div>
    <div class="modal-foot">${button('关闭', 'modal-close')}${foot}</div></form>`;
  if (!dialog.open) dialog.showModal();
  (dialog.querySelector('input:not([type="hidden"]), textarea, select') || dialog.querySelector('button')).focus();
}

function closeModal() {
  if (!dialog.open) return;
  UI.context++;
  UI.modalState = null;
  dialog.close();
  dialog.replaceChildren();
}

function loadRoute() {
  const [candidate, id = ''] = location.hash.slice(1).split('/');
  const page = Object.hasOwn(PAGES, candidate) ? candidate : 'home';
  closeModal();
  UI.context++;
  UI.page = page;
  UI.param = id;
  UI.jobForResume = page === 'resumes' ? id : '';
  render();
  window.scrollTo(0, 0);
}

function go(page, id = '') {
  const route = '#' + page + (id ? '/' + id : '');
  if (location.hash === route) loadRoute();
  else {
    history.pushState(null, '', route);
    loadRoute();
  }
}

function render() {
  const views = { home: homePage, jobs: () => jobsPage(), job: jobDetail, samples: () => jobsPage(true),
    sample: id => jobDetail(id, true), prep: prepPage, resumes: resumesPage, interviews: interviewsPage,
    interview: interviewDetail, knowledge: knowledgePage, profile: profilePage, settings: settingsPage };
  const parent = { job: 'jobs', prep: 'jobs', sample: 'samples', interview: 'interviews' }[UI.page];
  const active = parent || UI.page;
  const title = PAGES[UI.page][0];
  document.title = UI.page === 'home' ? '求职工作台' : title + ' · 求职工作台';
  const navGroup = (label, keys) => `<div class="nav-group"><span class="nav-label">${label}</span>
    <nav aria-label="${label}">${keys.map(key => `<button class="nav-item ${key === active ? 'active' : ''}"
      data-act="goto" data-page="${key}" ${key === active ? 'aria-current="page"' : ''}>
      <span class="ic">${icon(PAGES[key][1])}</span><span>${PAGES[key][0]}</span></button>`).join('')}</nav></div>`;
  $('root').innerHTML = `<div id="app">
    <aside class="side"><button class="brand" data-act="goto" data-page="home" aria-label="求职工作台首页">
      <span class="logo">${icon('route')}</span><span class="brand-copy"><strong>求职工作台</strong><small>本地职业档案</small></span></button>
      <div class="side-nav">${navGroup('求职流程', ['home', 'jobs', 'samples', 'resumes', 'interviews'])}
        ${navGroup('资料与设置', ['knowledge', 'profile', 'settings'])}</div>
      <div class="side-foot"><span class="local-status">${isDemo ? '虚构演示数据' : '本机存储'}</span>
        <span class="local-detail">数据仅保存在当前浏览器</span></div>
    </aside>
    <main class="main" id="main"><header class="topbar"><div class="page-heading">
      ${parent ? `<button class="back" data-act="goto" data-page="${parent}">${icon('arrow-left')}返回${PAGES[parent][0]}</button>` : ''}
      <h1>${title}</h1><p class="page-subtitle">${esc(PAGE_SUBTITLES[UI.page] || '')}</p></div><div class="btn-row workspace-controls">
        ${isDemo ? '<span class="mode demo-mode">演示工作区</span>' : ''}
        <span class="mode">${esc(S.settings.model ? '本机模型' : '离线规则')}</span>${workspaceButton()}
      </div></header>
      ${views[UI.page](UI.param)}
    </main></div>`;
  document.querySelectorAll('.clickable[data-act]').forEach(card => {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
  });
  document.querySelectorAll('.field > label').forEach((label, index) => {
    const input = label.parentElement.querySelector('input, select, textarea');
    if (input) {
      input.id ||= 'field-' + index;
      label.htmlFor = input.id;
    }
  });
  document.querySelectorAll('.kv > .k').forEach(label => {
    label.nextElementSibling?.querySelector('input, select')?.setAttribute('aria-label', label.textContent);
  });
}

function jobFields(job) {
  const list = (label, name) => field(label, name, arr(job[name]).join('\n'), { type: 'textarea', rows: 3 });
  return `<div class="f2">
    ${field('公司', 'company', job.company)}${field('岗位', 'title', job.title)}
    ${field('方向', 'direction', job.direction, { placeholder: '如：数据分析' })}
    ${field('类型', 'type', job.type, { choices: options(['', ...TYPES], job.type, '待确认') })}
    ${field('城市', 'city', job.city)}${field('投递截止日期', 'deadline', job.deadline, { type: 'date' })}
    ${field('行业', 'industry', job.industry)}${field('学历要求', 'education', job.education)}
    ${field('毕业届别或时间', 'graduation', job.graduation)}${field('招聘安排', 'recruitment_detail', job.recruitment_detail)}
    ${field('薪资', 'salary', job.salary)}${field('信息来源', 'source_name', job.source_name)}
    ${field('投递链接', 'apply_url', job.apply_url, { type: 'url' })}
    ${field('来源链接', 'source_link', job.source_link, { type: 'url' })}
  </div><div class="f2">
    ${list('硬性要求（每行一项）', 'hard_requirements')}${list('职责（每行一项）', 'responsibilities')}
    ${list('任职要求与优先项（每行一项）', 'qualifications')}${list('技能关键词（每行一项）', 'skills')}
    ${list('待确认信息（每行一项）', 'pending_info')}${list('渠道已注明（每行一项）', 'source_notes')}
  </div>${field('JD 原文', 'jd_text', job.jd_text, { type: 'textarea', rows: 6 })}`;
}

function jobModal(job = {}, sampleId = null) {
  openModal(job.id ? '编辑岗位' : '新增岗位', jobFields(job), submit('保存岗位', 'save-job'), true,
    { id: job.id || '', sampleId });
}

function importModal(sample = null) {
  openModal('导入岗位', `
    <p class="form-hint">粘贴 JD 或选择 UTF-8 文本文件。标注「公司：」「岗位：」「职责：」等标题有助于离线提取。</p>
    ${field('来源链接（可选）', 'source_link', '', { type: 'url' })}
    ${field('JD 正文', 'raw', sample?.jd_text || '', { required: true, type: 'textarea', rows: 9 })}
    ${field('选择 TXT / Markdown 文件', 'jd_file', '', { type: 'file', extra: 'accept=".txt,.md,.markdown,text/plain,text/markdown"' })}`,
    submit('提取字段', 'parse-jd'), true, { sampleId: sample?.id || null });
}

function jobPatch(form) {
  const patch = Object.fromEntries(['company', 'title', 'direction', 'type', 'city', 'deadline', 'jd_text',
    'industry', 'education', 'salary', 'source_name', 'recruitment_detail', 'graduation']
    .map(key => [key, String(form.get(key) || '').trim()]));
  if (patch.deadline && !validDate(patch.deadline)) throw new Error('请输入有效的截止日期');
  for (const key of ['source_link', 'apply_url']) patch[key] = linkValue(form.get(key));
  if (!['company', 'title', 'jd_text', 'source_link', 'apply_url'].some(key => patch[key])) {
    throw new Error('请填写公司、岗位、链接或 JD 正文中的至少一项');
  }
  for (const key of ['hard_requirements', 'qualifications', 'responsibilities', 'skills', 'pending_info', 'source_notes']) patch[key] = lines(form.get(key));
  return patch;
}

function resumeModal(base = null, draft = null, sent = false) {
  const job = jobById(UI.jobForResume) || jobById(base?.job_id);
  const label = sent ? '投递版' : job?.company ? job.company + '定制' : '修订版';
  const proposed = base ? (base.name || '简历') + ' · ' + label : '';
  const changes = draft ? `<div class="res-line">${esc(draft.summary)}</div>
    ${draft.changes.map((change, index) => `<div class="diff"><strong>${esc(change.section || '修改建议')}</strong>
      ${change.before ? `<p class="hint">原文 · ${esc(change.before)}</p>` : ''}
      ${field('建议表述', 'suggestion-' + index, change.after, { type: 'textarea', rows: 2 })}
      <p class="hint">${esc(change.reason)}</p><div class="btn-row">
        <button class="btn sm" type="button" data-act="apply-resume-suggestion" data-index="${index}">采纳此项</button>
        ${button('跳过此项', 'skip-resume-suggestion', '', 'sm')}</div></div>`).join('')}
    ${draft.optimized_content && draft.optimized_content !== base?.content?.trim() ? button('载入完整草稿', 'apply-full-resume', '', 'sm') : ''}
    ${evList('待核实', [...draft.risk, ...draft.pending_info], true)}` : '';
  openModal(sent ? '创建投递版' : base ? '新建简历修订版' : '新建简历',
    `${changes}${field('名称', 'name', proposed, { required: true })}
    <div class="f2">${field('方向', 'direction', base?.direction || jobDirection(job || {}) || '通用', { extra: 'list="resume-directions"' })}<datalist id="resume-directions">${options([...new Set(['通用', ...DIRECTIONS, ...S.profile.directions])])}</datalist>
    ${field('关联岗位', 'job_id', job?.id || '', { choices: jobOptions(job?.id) })}</div>
    ${field('正文', 'content', base?.content || draft?.optimized_content || '', { type: 'textarea', rows: 14, required: sent })}`,
    submit('保存简历', 'save-resume'), true, { baseId: base?.id || '', sent, note: draft?.summary || '',
      changes: draft?.changes || [], optimizedContent: draft?.optimized_content || '' });
}

function jobOptions(selected) {
  return '<option value="">不关联</option>' + S.jobs.map(job => `<option value="${job.id}" ${job.id === selected ? 'selected' : ''}>${esc([job.company, job.title].filter(Boolean).join(' · '))}</option>`).join('');
}

function interviewModal(review = {}, jobId = '') {
  openModal(review.id ? '编辑面试记录' : '记录面试', `
    ${field('关联岗位', 'job_id', '', { choices: jobOptions(review.job_id || jobId) })}
    <div class="f2">${field('公司（未关联时适用）', 'company', review.company)}${field('岗位（未关联时适用）', 'title', review.title)}
    ${field('轮次', 'round', '', { choices: options(ROUNDS, review.round || ROUNDS[0]) })}
    ${field('面试日期', 'date', review.date || (review.id ? '' : today()), { type: 'date' })}</div>
    ${field('面试回忆', 'raw_memory', review.raw_memory, { type: 'textarea', rows: 9, placeholder: '问：如何衡量活动效果？\n答：我介绍了转化率。\n卡点：没有解释对照组。' })}`,
    submit('保存面试', 'save-interview'), true, { id: review.id || '' });
}

function interviewAnalysisModal(review, result) {
  const questions = [...result.questions, {}];
  openModal('核对问题与回答', `
    ${field('摘要', 'summary', result.summary, { type: 'textarea', rows: 2 })}
    ${questions.map((q, index) => `<fieldset class="review-fields"><legend>${q.q ? esc(q.q) : '补充一题'}</legend>
      ${field('问题', 'q-' + index, q.q)}${field('我的回答', 'answer-' + index, q.my_answer, { type: 'textarea', rows: 3 })}
      ${field('回答思路', 'idea-' + index, q.idea)}${field('卡点', 'stuck-' + index, q.stuck)}
      ${field('明确反馈', 'feedback-' + index, q.feedback)}
      ${field('置信度', 'confidence-' + index, '', { choices: options(['高', '中', '低'], q.confidence || '低') })}
    </fieldset>`).join('')}
    ${field('待补充（每行一项）', 'missing', result.missing.join('\n'), { type: 'textarea', rows: 3 })}`,
    submit('保存问题与回答', 'confirm-analysis'), true,
    { id: review.id, revision: review.updated_at, count: questions.length, disclaimer: result.disclaimer });
}

function evaluationModal(review, result) {
  const list = (label, name) => field(label + '（每行一项）', name, arr(result[name]).join('\n'), { type: 'textarea', rows: 3 });
  openModal('核对面试评估', `
    ${field('发挥评估', 'performance', result.performance, { type: 'textarea', rows: 3 })}
    <div class="f2">${list('表现亮点', 'strengths')}${list('待改进', 'improvements')}
    ${list('发展建议', 'advice')}${list('行动清单', 'action_items')}</div>
    ${result.good_answers.length ? '<h3>待保存的优质回答</h3>' : ''}
    ${result.good_answers.map((entry, index) => `<fieldset class="review-fields"><legend>优质回答</legend>
      ${field('问题', 'q-' + index, entry.q)}${field('回答', 'answer-' + index, entry.answer, { type: 'textarea' })}</fieldset>`).join('')}`,
    submit('保存评估', 'confirm-evaluation'), true,
    { id: review.id, revision: review.updated_at, count: result.good_answers.length, disclaimer: result.disclaimer });
}

function knowledgeModal(item = {}) {
  openModal(item.id ? '编辑知识条目' : '新增知识条目', `
    <div class="f2">${field('类型', 'type', '', { choices: options(K_TYPES, item.type) })}${field('方向', 'direction', item.direction)}</div>
    ${field('标题', 'title', item.title, { required: true })}
    ${field('内容', 'content', item.content, { type: 'textarea', rows: 9 })}
    ${field('链接（可选）', 'link', item.link, { type: 'url' })}`,
    submit('保存条目', 'save-entry'), true, { id: item.id || '' });
}

function settingsPage() {
  return `<section class="card settings-card"><h2>${workspaceLabel}</h2>
    <p>${isDemo ? '当前使用虚构数据。这里的编辑和备份属于演示工作区。' : '演示工作区内置完整求职记录，可在独立的存储中试用。'}</p>
    <div class="btn-row">${workspaceButton()}
      ${isDemo ? button('重置演示数据', 'reset-demo', '', 'danger') : ''}</div>
  </section><section class="card settings-card"><h2>备份与恢复</h2>
    <p>可导出${workspaceLabel}里保存的档案、岗位、简历、面试和知识条目。</p>
    <div class="btn-row">${button('导出 JSON 备份', 'export-backup', '', 'primary')}
      ${button('从备份恢复', 'open-restore')}</div>
  </section><section class="card settings-card"><h2>分析方式</h2>
    <p>默认使用离线规则。本机运行 Ollama 时，可以选择已下载的模型，用来提取岗位、匹配、整理简历和复盘。</p>
    <p class="mode">当前方式 · ${esc(S.settings.model || '离线规则')}</p>
    <div class="btn-row">${button('检测本机模型', 'detect-models')}
      ${S.settings.model ? button('切换到离线规则', 'disable-model') : ''}</div></section>`;
}

function profilePatch() {
  const val = key => document.querySelector(`[data-p="${key}"]`).value.trim();
  return {
    basic: Object.fromEntries(['name', 'school', 'grade', 'major', 'education', 'graduation_date'].map(key => [key, val('basic.' + key)])),
    preferences: { cities: split(val('preferences.cities')), time: val('preferences.time') },
    directions: split(val('directions')), skills: split(val('skills')),
  };
}

function editProfileItem(key, index) {
  const item = S.profile[key][index];
  if (!item) throw new Error('此档案条目已不存在');
  const experience = key === 'experiences';
  openModal(experience ? '编辑经历' : '编辑作品', experience
    ? `${field('经历标题', 'title', item.title, { required: true })}
      ${field('时间段', 'period', item.period)}${field('具体内容', 'detail', item.detail, { type: 'textarea' })}`
    : `${field('作品名称', 'name', item.name, { required: true })}${field('说明', 'note', item.note, { type: 'textarea' })}`,
    submit('保存', 'save-profile-item'), false, { key, index, item });
}

function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name.replace(/[/:*?"<>|\\]/g, '_');
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saved(message, route, id) {
  closeModal();
  if (route) go(route, id);
  else render();
  toast(message);
}

function assertRevision(item, revision) {
  if (item.updated_at !== revision) throw new Error('此记录在分析期间有更新，请重新分析');
}

async function analyze(trigger, kind, input, display) {
  const context = UI.context;
  const model = S.settings.model;
  trigger.disabled = true;
  const label = trigger.textContent;
  trigger.textContent = model ? '本机模型分析中…' : '正在整理…';
  try {
    const result = await Analysis.run(kind, input, model);
    if (context === UI.context) display(result);
  } finally {
    trigger.disabled = false;
    trigger.textContent = label;
  }
}

function removeModal(table, id) {
  const messages = {
    jobs: ['删除岗位', '该岗位将从岗位库移除。已关联的面试和简历会保留，并解除关联。'],
    resumes: ['删除简历', '该版本将从简历中心移除，并从关联岗位解除。'],
    interviews: ['删除面试记录', '该记录将从面试复盘移除。已存入知识库的条目会继续保留。'],
    knowledge: ['删除知识条目', '该条目将从知识库移除。'],
  };
  const [title, description] = messages[table];
  openModal(title, `<p>${description}</p>`, submit('确认删除', 'confirm-remove', 'danger'), false, { table, id });
}

function remove(data, table, id) {
  const row = recordById(data, table, id);
  if (table === 'resumes' && row.kind === 'original') throw new Error('原版简历为只读');
  if (table === 'jobs') {
    for (const collection of [data.resumes, data.interviews]) {
      collection.filter(link => link.job_id === id).forEach(link => { link.job_id = null; });
    }
  } else if (table === 'resumes') {
    data.jobs.filter(job => job.resume_id === id).forEach(job => { job.resume_id = null; });
    data.resumes.filter(resume => resume.based_on === id).forEach(resume => { resume.based_on = null; });
  } else if (table === 'interviews') {
    data.knowledge.filter(entry => entry.interview_id === id).forEach(entry => { entry.interview_id = null; });
  } else if (row.interview_id) {
    const interview = data.interviews.find(review => review.id === row.interview_id);
    if (interview) interview.knowledge_saved = false;
  }
  data[table] = data[table].filter(item => item.id !== id);
}

function reviewKnowledgeEntries(review) {
  const ev = review.evaluation;
  if (!ev) return [];
  const title = [review.company, review.round, '复盘结论'].filter(Boolean).join(' · ');
  const entries = [{ key: 'summary', type: '复盘结论', title, content: [
    ['面试结果', review.result], ['发挥评估', ev.performance], ['亮点', arr(ev.strengths).join('；')],
    ['待改进', arr(ev.improvements).join('；')], ['发展建议', arr(ev.advice).join('；')],
    ['行动清单', arr(ev.action_items).join('；')],
  ].filter(([, content]) => content).map(([title, content]) => `【${title}】${content}`).join('\n') }];
  for (const answer of arr(ev.good_answers)) {
    if (!answer.q || !answer.answer) continue;
    const key = 'answer:' + answer.q.trim().toLowerCase();
    if (!entries.some(entry => entry.key === key)) entries.push({ key, type: '优质回答', title: answer.q, content: answer.answer });
  }
  return entries;
}

function saveReviewToKnowledge(data, id, selections) {
  const review = recordById(data, 'interviews', id);
  const entries = reviewKnowledgeEntries(review).filter(entry => selections.includes(entry.key));
  if (!entries.length) throw new Error('请至少选择一条可保存内容');
  const job = data.jobs.find(job => job.id === review.job_id);
  for (const { key, ...fields } of entries) {
    const existing = data.knowledge.find(entry => entry.interview_id === id && entry.review_key === key);
    const patch = { ...fields, source: 'review', interview_id: id, review_key: key, direction: job?.direction || '' };
    if (existing) update(data, 'knowledge', existing.id, patch);
    else insert(data, 'knowledge', patch);
  }
  update(data, 'interviews', id, { knowledge_saved: true });
}

document.addEventListener('click', async event => {
  const trigger = event.target.closest('[data-act]');
  if (!trigger) return;
  const { act, id, page, job, idx, kind } = trigger.dataset;
  try {
    switch (act) {
      case 'goto':
        if (trigger.dataset.filter) UI.filter = { status: trigger.dataset.filter };
        go(page, id || job);
        break;
      case 'open-position': go('job', id); break;
      case 'open-review': go('interview', id); break;
      case 'clear-job-filters':
        if (UI.page === 'samples') UI.sampleFilter = {};
        else UI.filter = {};
        render();
        break;
      case 'open-compare': {
        const sampleMode = UI.page === 'samples';
        comparePicker(filteredJobs(sampleMode ? JD_SAMPLES.jobs : S.jobs, jobFilters()), sampleMode);
        break;
      }
      case 'copy-sample': {
        const sample = sampleById(id);
        if (!sample) throw new Error('样本已不存在');
        const copy = await mutate(data => addSample(data, sample));
        saved('测试副本已添加', 'job', copy.id);
        break;
      }
      case 'copy-filtered-samples': {
        const ids = filteredJobs(JD_SAMPLES.jobs, UI.sampleFilter).filter(sample => !sampleCopy(S, sample.id)).map(sample => sample.id);
        if (!ids.length) throw new Error('没有可添加的测试样本');
        openModal('添加筛选后的测试样本',
          `<p>将添加 ${ids.length} 条测试副本。已添加的样本保留原有编辑和跟进记录。</p>`,
          submit('添加测试副本', 'confirm-copy-samples'), false, { ids });
        break;
      }
      case 'parse-sample': {
        const sample = sampleById(id);
        if (sample) importModal(sample);
        break;
      }
      case 'preview-sample-match': {
        const job = sampleById(id);
        if (job) await analyze(trigger, 'match', { job, profile: S.profile }, result =>
          openModal('测试样本人岗匹配', matchHtml(result), '', true));
        break;
      }
      case 'edit-prep-task': {
        const job = recordById(S, 'jobs', id);
        const taskId = trigger.dataset.task;
        const task = arr(job.preparation).find(item => item.id === taskId);
        if (taskId && !task) throw new Error('这条任务已不存在');
        prepTaskModal(job, task);
        break;
      }
      case 'ask-remove-prep': {
        const { jobId, taskId } = UI.modalState;
        openModal('删除准备任务', '<p>将从此岗位的准备清单移除这条任务。</p>',
          submit('确认删除', 'remove-prep-task', 'danger'), false, { jobId, taskId });
        break;
      }
      case 'suggest-prep': {
        const job = recordById(S, 'jobs', id);
        const existing = new Set(arr(job.preparation).map(task => task.key));
        const suggestions = prepSuggestions(job, S).filter(task => !existing.has(task.key));
        if (!suggestions.length) throw new Error('暂无新建议。可补充岗位要求、匹配结论或知识库资料。');
        openModal('选择准备任务', `<div class="selection-list">${suggestions.map((task, index) => `
          <label><input type="checkbox" name="suggestion" value="${index}" checked>
          <span><strong>${esc(task.title)}</strong><small>${esc(task.detail)}</small></span></label>`).join('')}</div>`,
          submit('加入准备清单', 'confirm-prep-suggestions'), true, { id, suggestions });
        break;
      }
      case 'import-profile-resume': profileResumeModal(); break;
      case 'apply-resume-suggestion': {
        const suggestion = trigger.closest('.diff');
        const after = suggestion.querySelector('textarea').value.trim();
        const before = UI.modalState.changes[Number(trigger.dataset.index)]?.before?.trim();
        if (!after) throw new Error('请填写要采纳的表述');
        const content = dialog.querySelector('textarea[name="content"]');
        const original = content.value;
        if (before && original.includes(before) && before !== after) {
          content.value = original.replace(before, () => after);
        } else if (before === after && original.includes(after)) {
          const remaining = original.replace(after, '').replace(/\n{3,}/g, '\n\n').trim();
          content.value = remaining ? after + '\n\n' + remaining : after;
        } else if (!original.includes(after)) {
          content.value = [original.trim(), after].filter(Boolean).join('\n\n');
        }
        suggestion.querySelectorAll('button').forEach(button => { button.disabled = true; });
        trigger.textContent = '已采纳';
        break;
      }
      case 'skip-resume-suggestion': {
        trigger.closest('.diff').querySelectorAll('button').forEach(button => { button.disabled = true; });
        trigger.textContent = '已跳过';
        break;
      }
      case 'apply-full-resume':
        dialog.querySelector('textarea[name="content"]').value = UI.modalState.optimizedContent;
        dialog.querySelectorAll('[data-act="apply-resume-suggestion"],[data-act="skip-resume-suggestion"]').forEach(button => {
          button.disabled = true;
        });
        trigger.disabled = true;
        trigger.textContent = '已载入完整草稿';
        break;

      case 'modal-close': closeModal(); break;
      case 'open-import': importModal(); break;
      case 'edit-job': jobModal(id ? recordById(S, 'jobs', id) : undefined); break;
      case 'save-job-progress': {
        const inputs = [...trigger.closest('.card').querySelectorAll('[data-job-progress]')];
        const patch = Object.fromEntries(inputs.map(input => [input.name, input.value.trim()]));
        patch.resume_id ||= null;
        if (patch.status === '已归档' || patch.application_result === '不申请') {
          patch.status = '已归档';
        }
        await mutate(data => {
          const job = recordById(data, 'jobs', id);
          if (patch.resume_id) recordById(data, 'resumes', patch.resume_id);
          if ((job.resume_id || null) !== patch.resume_id) patch.match = null;
          if (patch.status !== job.status || patch.application_result !== (job.application_result || '未记录') ||
              patch.outcome_note !== (job.outcome_note || '')) {
            patch.activity = [...arr(job.activity), { at: now(), status: patch.status, result: patch.application_result, note: patch.outcome_note }];
          }
          update(data, 'jobs', id, patch);
        });
        saved('岗位跟进已保存');
        break;
      }
      case 'del-job': removeModal('jobs', id); break;
      case 'del-resume': removeModal('resumes', id); break;
      case 'del-interview': removeModal('interviews', id); break;
      case 'del-knowledge': removeModal('knowledge', id); break;
      case 'ai-match': {
        const position = recordById(S, 'jobs', id);
        await analyze(trigger, 'match', { job: position, profile: S.profile, resume: S.resumes.find(r => r.id === position.resume_id) },
          result => openModal('核对人岗匹配结果', matchHtml(result), submit('采纳结论', 'confirm-match'), true,
            { id, revision: position.updated_at, result }));
        break;
      }
      case 'new-resume': resumeModal(); break;
      case 'view-resume': resumeViewModal(recordById(S, 'resumes', id)); break;
      case 'download-resume': {
        const resume = recordById(S, 'resumes', id);
        download(resume.content || '', (resume.name || '简历') + '.txt', 'text/plain;charset=utf-8');
        break;
      }
      case 'edit-resume': resumeModal(recordById(S, 'resumes', id)); break;
      case 'mark-sent': resumeModal(recordById(S, 'resumes', id), null, true); break;
      case 'ai-resume': {
        const resume = recordById(S, 'resumes', id);
        const position = jobById(UI.jobForResume) || jobById(resume.job_id);
        await analyze(trigger, 'resume', { resume, profile: S.profile, job: position },
          result => resumeModal(resume, result));
        break;
      }
      case 'new-interview': interviewModal(id ? recordById(S, 'interviews', id) : undefined, job); break;
      case 'ai-analyze': {
        const review = recordById(S, 'interviews', id);
        if (!review.raw_memory?.trim()) throw new Error('请先填写面试回忆');
        await analyze(trigger, 'interview', { raw: review.raw_memory }, result => interviewAnalysisModal(review, result));
        break;
      }
      case 'ai-evaluate': {
        const review = recordById(S, 'interviews', id);
        if (!review.analysis) throw new Error('请先保存问题与回答');
        await analyze(trigger, 'evaluation', { interview: review }, result => evaluationModal(review, result));
        break;
      }
      case 'save-knowledge': {
        const review = recordById(S, 'interviews', id);
        const entries = reviewKnowledgeEntries(review);
        if (!entries.length) throw new Error('请先保存面试评估');
        openModal('选择要保留的复盘内容', `<div class="selection-list">${entries.map(entry => `
          <label><input type="checkbox" name="review_entry" value="${esc(entry.key)}" checked>
          <span><strong>${esc(entry.title)}</strong><small>${esc(entry.type)}</small></span></label>`).join('')}</div>`,
          submit('保存所选内容', 'confirm-review-knowledge'), true, { id, revision: review.updated_at });
        break;
      }
      case 'new-knowledge': knowledgeModal(id ? recordById(S, 'knowledge', id) : undefined); break;
      case 'view-knowledge': {
        const entry = recordById(S, 'knowledge', id);
        const link = safeUrl(entry.link);
        openModal(entry.title || '知识条目',
          `<p class="muted">${esc(entry.type)}</p><div class="resume-content">${esc(entry.content || '（正文为空）')}</div>
          ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">打开收藏链接</a>` : ''}`, '', true);
        break;
      }
      case 'save-profile': {
        const patch = profilePatch();
        await mutate(data => Object.assign(data.profile, patch));
        saved('档案已保存');
        break;
      }
      case 'add-exp':
      case 'add-work': {
        const experience = act === 'add-exp';
        const entry = experience
          ? { title: $('exp-title').value.trim(), period: $('exp-period').value.trim(), detail: $('exp-detail').value.trim() }
          : { name: $('work-name').value.trim(), note: $('work-note').value.trim() };
        if (!(experience ? entry.title : entry.name)) throw new Error(experience ? '请填写经历标题' : '请填写作品名称');
        const patch = profilePatch();
        await mutate(data => {
          Object.assign(data.profile, patch);
          data.profile[experience ? 'experiences' : 'works'].push(entry);
        });
        saved(experience ? '经历已添加' : '作品已添加');
        break;
      }
      case 'edit-profile-item': editProfileItem(kind, Number(idx)); break;
      case 'del-exp':
      case 'del-work': {
        const key = act === 'del-exp' ? 'experiences' : 'works';
        const index = Number(idx);
        openModal('删除档案条目', '<p>该条目将从个人档案移除。</p>', submit('确认删除', 'remove-profile-item', 'danger'),
          false, { key, index, item: S.profile[key][index] });
        break;
      }
      case 'switch-workspace':
        switchWorkspace();
        break;
      case 'reset-demo':
        if (isDemo) openModal('重置演示数据', '<p>会用初始样例替换演示工作区里的编辑和新增记录。</p>',
          submit('确认重置演示数据', 'confirm-reset-demo', 'danger'));
        break;
      case 'export-backup':
        download(Store.encode(S), '求职工作台-' + (isDemo ? '演示-' : '') + today() + '.json', 'application/json');
        break;
      case 'open-restore':
        openModal('从备份恢复', field('选择备份文件', 'backup', '', { type: 'file', required: true, extra: 'accept=".json,application/json"' }),
          submit('检查文件', 'inspect-backup'));
        break;
      case 'detect-models': {
        const context = UI.context;
        trigger.disabled = true;
        try {
          const response = await fetch('/api/model/list', { signal: AbortSignal.timeout(6000) });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || '无法连接 Ollama');
          if (context !== UI.context) break;
          UI.modelOptions = result.models;
          if (!UI.modelOptions.length) throw new Error('Ollama 已连接，请先下载一个本机模型');
          openModal('选择本机模型', field('模型', 'model', '', { choices: options(UI.modelOptions, S.settings.model) }),
            submit('启用模型', 'enable-model'));
        } finally { trigger.disabled = false; }
        break;
      }
      case 'disable-model':
        await mutate(data => { data.settings.model = ''; });
        saved('已切换到离线规则');
        break;
    }
  } catch (error) { toast(error.message || '操作失败', true); }
});

dialog.addEventListener('submit', async event => {
  event.preventDefault();
  const action = event.submitter?.dataset.submit;
  if (!action || event.submitter.disabled) return;
  const form = new FormData(event.target);
  const val = key => String(form.get(key) || '').trim();
  const state = UI.modalState || {};
  const trigger = event.submitter;
  trigger.disabled = true;
  const errorLine = event.target.querySelector('.form-error');
  errorLine.hidden = true;
  try {
    switch (action) {
      case 'compare-jobs': {
        const selected = [...new Set(form.getAll('compare_id'))];
        if (selected.length < 2 || selected.length > 4 || selected.some(id => !state.allowed.includes(id))) {
          throw new Error('请选择 2–4 个岗位');
        }
        const jobs = selected.map(id => state.sampleMode ? sampleById(id) : jobById(id));
        if (jobs.some(job => !job)) throw new Error('所选岗位有更新，请重新选择');
        compareJobs(jobs);
        break;
      }
      case 'confirm-copy-samples': {
        const count = await mutate(data => {
          const additions = state.ids.filter(id => !sampleCopy(data, id)).map(sampleById).filter(Boolean);
          additions.forEach(sample => addSample(data, sample));
          return additions.length;
        });
        saved(count ? `已添加 ${count} 条测试副本` : '这些样本已在岗位库');
        break;
      }
      case 'confirm-prep-suggestions': {
        const selected = [...new Set(form.getAll('suggestion'))].map(index => state.suggestions[Number(index)]).filter(Boolean);
        if (!selected.length) throw new Error('请至少选择一条任务');
        const count = await mutate(data => {
          const job = recordById(data, 'jobs', state.id);
          const existing = new Set(arr(job.preparation).map(task => task.key));
          const additions = selected.filter(task => !existing.has(task.key))
            .map(task => ({ ...task, id: crypto.randomUUID(), completed: false }));
          update(data, 'jobs', job.id, { preparation: [...arr(job.preparation), ...additions] });
          return additions.length;
        });
        saved(count ? `已添加 ${count} 项准备任务` : '所选建议已经添加');
        break;
      }
      case 'save-prep-task':
      case 'remove-prep-task': {
        await mutate(data => {
          const job = recordById(data, 'jobs', state.jobId);
          const tasks = [...arr(job.preparation)];
          const index = tasks.findIndex(task => task.id === state.taskId);
          if (state.taskId && index < 0) throw new Error('这条任务已经移除');
          if (action === 'remove-prep-task') tasks.splice(index, 1);
          else {
            if (!val('title')) throw new Error('请填写任务名称');
            if (val('due') && !validDate(val('due'))) throw new Error('请输入有效的截止日期');
            const patch = { title: val('title'), detail: val('detail'), priority: val('priority'),
              due: val('due'), knowledge_id: val('knowledge_id') || null };
            if (patch.knowledge_id) recordById(data, 'knowledge', patch.knowledge_id);
            if (index < 0) tasks.push({ ...patch, id: crypto.randomUUID(), completed: false });
            else tasks[index] = { ...tasks[index], ...patch };
          }
          update(data, 'jobs', job.id, { preparation: tasks });
        });
        saved(action === 'remove-prep-task' ? '任务已删除' : '任务已保存');
        break;
      }
      case 'confirm-review-knowledge':
        await mutate(data => {
          assertRevision(recordById(data, 'interviews', state.id), state.revision);
          saveReviewToKnowledge(data, state.id, form.getAll('review_entry'));
        });
        saved('所选复盘内容已保存到知识库');
        break;
      case 'parse-profile-resume':
        if (!val('raw')) throw new Error('请填写简历正文');
        reviewProfileResume(String(form.get('raw')));
        break;
      case 'save-profile-resume': {
        const name = val('resume_name');
        const content = String(form.get('content') || '');
        if (!name || !content.trim()) throw new Error('请填写简历名称和正文');
        const profile = profilePatch();
        const contributed = Object.fromEntries(['name', 'school', 'major', 'grade'].map(key => [key, val(key)]).filter(([, value]) => value));
        await mutate(data => {
          Object.assign(data.profile, profile);
          Object.assign(data.profile.basic, contributed);
          data.profile.skills = [...new Set([...profile.skills, ...split(val('skills')).flatMap(skill => skill.split('、').map(value => value.trim()).filter(Boolean))])];
          const experienceTitles = new Set(data.profile.experiences.map(item => item.title));
          for (const title of new Set(lines(val('experiences')))) {
            if (!experienceTitles.has(title)) data.profile.experiences.push({ title, period: '', detail: '' });
          }
          if (!data.resumes.some(resume => resume.content === content)) {
            insert(data, 'resumes', { name, content, direction: '通用', kind: data.resumes.length ? 'direction' : 'original',
              version: 1, confirmed: true });
          }
        });
        saved('档案和简历已保存');
        break;
      }
      case 'parse-jd': {
        const raw = val('raw');
        if (!raw) throw new Error('请填写 JD 正文');
        const link = linkValue(val('source_link'));
        await analyze(trigger, 'jd', { raw }, result => jobModal({ ...result, source_link: link, jd_text: raw }, state.sampleId));
        break;
      }
      case 'save-job': {
        const fields = jobPatch(form);
        const row = await mutate(data => {
          if (!state.id) {
            if (state.sampleId && sampleCopy(data, state.sampleId)) throw new Error('这条样本已在岗位库，请打开已有测试副本');
            return insert(data, 'jobs', newJobFields({ ...fields, ...(state.sampleId && sampleMetadata(state.sampleId)) }));
          }
          const previous = recordById(data, 'jobs', state.id);
          const criteriaChanged = Object.keys(fields).some(key => JSON.stringify(previous[key]) !== JSON.stringify(fields[key]));
          return update(data, 'jobs', state.id, { ...fields, ...(criteriaChanged && { match: null }) });
        });
        saved('岗位已保存', 'job', row.id);
        break;
      }
      case 'confirm-match':
        await mutate(data => {
          const job = recordById(data, 'jobs', state.id);
          assertRevision(job, state.revision);
          update(data, 'jobs', state.id, { match: { ...state.result, confirmed_at: now() } });
        });
        saved('已采纳匹配结论');
        break;
      case 'save-resume': {
        const name = val('name');
        const content = val('content');
        if (!name || (state.sent && !content)) throw new Error(state.sent ? '请填写名称和正文' : '请填写名称');
        await mutate(data => {
          const base = state.baseId ? recordById(data, 'resumes', state.baseId) : null;
          const jobId = val('job_id') || null;
          if (jobId) recordById(data, 'jobs', jobId);
          const rootId = base ? (base.root_id || base.id) : null;
          const version = rootId
            ? Math.max(base.version || 1, ...data.resumes.filter(resume => resume.root_id === rootId || resume.id === rootId).map(resume => resume.version || 1)) + 1
            : 1;
          const kind = state.sent ? 'sent' : !data.resumes.length ? 'original' : jobId ? 'job' : 'direction';
          const row = insert(data, 'resumes', {
            name, content, direction: val('direction'), job_id: jobId, based_on: base?.id || null,
            root_id: rootId, kind, version, confirmed: kind !== 'direction' || Boolean(content), note: state.note,
          });
          if (state.sent && jobId) update(data, 'jobs', jobId, { resume_id: row.id });
        });
        saved('简历版本已保存');
        break;
      }
      case 'save-interview': {
        const row = await mutate(data => {
          const jobId = val('job_id') || null;
          const job = jobId ? recordById(data, 'jobs', jobId) : null;
          const patch = { job_id: jobId, company: job?.company || val('company'), title: job?.title || val('title'),
            round: val('round'), date: val('date'), raw_memory: val('raw_memory'), mode: '文字复盘' };
          if (!state.id) return insert(data, 'interviews', { ...patch, result: '未知', status: '待分析' });
          const previous = recordById(data, 'interviews', state.id);
          if (previous.raw_memory !== patch.raw_memory) {
            Object.assign(patch, { analysis: null, evaluation: null, knowledge_saved: false, status: '待分析' });
          }
          return update(data, 'interviews', state.id, patch);
        });
        saved('面试记录已保存', 'interview', row.id);
        break;
      }
      case 'confirm-analysis': {
        const questions = Array.from({ length: state.count }, (_, index) => ({
          q: val('q-' + index), my_answer: val('answer-' + index), idea: val('idea-' + index),
          stuck: val('stuck-' + index), feedback: val('feedback-' + index), confidence: val('confidence-' + index),
        })).filter(q => q.q);
        await mutate(data => {
          const interview = recordById(data, 'interviews', state.id);
          assertRevision(interview, state.revision);
          update(data, 'interviews', state.id, {
            analysis: { summary: val('summary'), questions, missing: lines(val('missing')), disclaimer: state.disclaimer },
            status: '待补充结果', evaluation: null, knowledge_saved: false,
          });
        });
        saved('问题与回答已保存');
        break;
      }
      case 'confirm-evaluation': {
        const evaluation = Object.fromEntries(['strengths', 'improvements', 'advice', 'action_items'].map(key => [key, lines(val(key))]));
        evaluation.performance = val('performance');
        evaluation.disclaimer = state.disclaimer;
        evaluation.good_answers = Array.from({ length: state.count }, (_, index) =>
          ({ q: val('q-' + index), answer: val('answer-' + index) })).filter(entry => entry.q && entry.answer);
        await mutate(data => {
          const interview = recordById(data, 'interviews', state.id);
          assertRevision(interview, state.revision);
          update(data, 'interviews', state.id, { evaluation, status: '已复盘', knowledge_saved: false });
        });
        saved('面试评估已保存');
        break;
      }
      case 'save-entry': {
        const patch = { title: val('title'), content: val('content'), direction: val('direction'), type: val('type'),
          link: linkValue(val('link')) };
        if (!patch.title) throw new Error('请填写条目标题');
        await mutate(data => state.id ? update(data, 'knowledge', state.id, patch)
          : insert(data, 'knowledge', { ...patch, source: 'manual' }));
        saved('知识条目已保存');
        break;
      }
      case 'confirm-remove': {
        await mutate(data => remove(data, state.table, state.id));
        const target = UI.page === 'job' ? 'jobs' : UI.page === 'interview' ? 'interviews' : '';
        saved('已删除', target);
        break;
      }
      case 'save-profile-item':
      case 'remove-profile-item': {
        const { key, index, item } = state;
        const patch = profilePatch();
        await mutate(data => {
          if (JSON.stringify(data.profile[key][index]) !== JSON.stringify(item)) throw new Error('档案已更新，请刷新后重试');
          Object.assign(data.profile, patch);
          if (action === 'remove-profile-item') data.profile[key].splice(index, 1);
          else data.profile[key][index] = key === 'experiences'
            ? { title: val('title'), period: val('period'), detail: val('detail') }
            : { name: val('name'), note: val('note') };
        });
        saved(action === 'remove-profile-item' ? '档案条目已删除' : '档案条目已保存');
        break;
      }
      case 'inspect-backup': {
        const data = await Store.loadBackup(form.get('backup'));
        if (!errorLine.isConnected) break;
        openModal('确认恢复备份', `<p>目标为${workspaceLabel}。将载入 ${data.jobs.length} 个岗位、${data.resumes.length} 份简历、
          ${data.interviews.length} 条面试记录和 ${data.knowledge.length} 个知识条目，并用备份中的档案替换当前数据。</p>`,
          submit('替换当前数据', 'restore-backup', 'danger'), false, { data });
        break;
      }
      case 'restore-backup':
        await replaceWorkspace(state.data);
        saved('备份已恢复', 'settings');
        break;
      case 'confirm-reset-demo':
        if (isDemo) {
          await replaceWorkspace(DemoData.create());
          saved('演示数据已重置', 'home');
        }
        break;
      case 'enable-model': {
        const model = val('model');
        if (!UI.modelOptions.includes(model)) throw new Error('请选择已安装的模型');
        await mutate(data => { data.settings.model = model; });
        saved('本机模型已启用');
        break;
      }
    }
  } catch (error) {
    if (errorLine.isConnected) {
      errorLine.textContent = error.message || '操作失败';
      errorLine.hidden = false;
      errorLine.scrollIntoView({ block: 'nearest' });
    } else toast(error.message || '操作失败', true);
  } finally { trigger.disabled = false; }
});

document.addEventListener('change', async event => {
  const element = event.target;
  const { act, id, k } = element.dataset;
  try {
    if (element.name === 'jd_file' && element.files.length) {
      const file = element.files[0];
      if (!/\.(txt|md|markdown)$/i.test(file.name) || file.size > 1024 * 1024) {
        element.value = '';
        throw new Error('请选择不超过 1 MB 的 TXT 或 Markdown 文件');
      }
      const form = element.form;
      const text = (await file.text()).replace(/^\uFEFF/, '');
      if (form.isConnected) form.elements.raw.value = text;
    } else if (act === 'toggle-task') {
      const completed = element.checked;
      await mutate(data => {
        const job = recordById(data, 'jobs', id);
        const task = arr(job.preparation).find(task => task.id === element.dataset.task);
        if (!task) throw new Error('这条任务已不存在');
        task.completed = completed;
        update(data, 'jobs', job.id, {});
      });
      if (element.isConnected) render();
      toast(completed ? '任务已完成' : '任务已重新打开');
    } else if (act === 'iv-field') {
      await mutate(data => {
        const review = recordById(data, 'interviews', id);
        update(data, 'interviews', id, { result: element.value, evaluation: null, knowledge_saved: false,
          status: review.analysis ? '待补充结果' : '待分析' });
      });
      if (element.isConnected) render();
      toast('面试结果已保存');
    } else if (act === 'job-filter' || act === 'k-filter') {
      if (act === 'job-filter') jobFilters()[k] = element.value;
      else UI.kfilter.type = element.value;
      render();
      document.querySelector(act === 'job-filter' ? `[data-act="${act}"][data-k="${k}"]` : '[data-act="k-filter"]')?.focus();
    }
  } catch (error) { toast(error.message || '保存失败', true); }
});

document.addEventListener('input', event => {
  const { target } = event;
  const act = target.dataset.act;
  if (!['job-search', 'k-search'].includes(act) || event.isComposing) return;
  const { selectionStart, selectionEnd } = target;
  (act === 'job-search' ? jobFilters() : UI.kfilter).q = target.value;
  render();
  const replacement = document.querySelector(`[data-act="${act}"]`);
  replacement.focus();
  replacement.setSelectionRange(selectionStart, selectionEnd);
});

document.addEventListener('keydown', event => {
  const card = event.target.closest('.clickable[role="button"]');
  if (card && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    card.click();
  }
});
dialog.addEventListener('cancel', event => { event.preventDefault(); closeModal(); });
window.addEventListener('storage', async event => {
  if (!S || (event.key !== workspaceStorage && event.key !== null)) return;
  try {
    S = ordered(await withWorkspaceLock(readWorkspace));
    if (!dialog.open && !document.activeElement.matches('input, select, textarea')) render();
  } catch (error) { toast(error.message, true); }
});

async function start() {
  try {
    S = ordered(await withWorkspaceLock(readWorkspace));
    loadRoute();
  } catch (error) {
    S = Store.empty();
    const recovery = isDemo ? button('重置演示数据', 'reset-demo', '', 'danger') : '';
    $('root').innerHTML = `<main class="main recovery"><section class="card"><h1>本地数据暂时无法读取</h1>
      <p>${esc(error.message)}</p><p>可以选择此前导出的备份恢复${workspaceLabel}。</p>
      <div class="btn-row">${button('从备份恢复', 'open-restore', '', 'primary')}${recovery}${workspaceButton()}</div></section></main>`;
  }
}

window.addEventListener('hashchange', () => { if (S) loadRoute(); });
start();
