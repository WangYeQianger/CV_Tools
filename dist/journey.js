'use strict';

const DEGREES = ['大专', '本科', '硕士', '博士'];
const APPLICATION_RESULTS = ['未记录', '等待反馈', '未获面试', '未通过', '收到录用', '已接受', '已拒绝', '不申请'];
const CLOSED_STATUSES = ['已结束', '已归档'];
const sampleById = id => JD_SAMPLES.jobs.find(job => job.id === id);
const sampleCopy = (data, id) => data.jobs.find(job => job.sample_id === id &&
  (job.sample_collection ? job.sample_collection === JD_SAMPLES.collection : job.company === sampleById(id)?.company));

function sampleMetadata(id) {
  return { sample_id: id, sample_collection: JD_SAMPLES.collection, sample_collected_on: JD_SAMPLES.collectedOn };
}

function jobDirection(job) {
  return (job.direction || '').split(/[（(]/, 1)[0].trim();
}

function jobCities(job) {
  return (job.city || '').replace(/（[^）]*）|\([^)]*\)/g, '').split(/[\/、，,]/).map(city => city.trim()).filter(Boolean);
}

function degreeLevel(text = '') {
  if (/大专|专科/.test(text)) return '大专';
  if (/本科/.test(text)) return '本科';
  if (/硕|研究生/.test(text)) return '硕士';
  if (/博士/.test(text)) return '博士';
  return '';
}

function jobFilters() {
  return UI.page === 'samples' ? UI.sampleFilter : UI.filter;
}

function filteredJobs(jobs, filters) {
  const query = (filters.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = jobs.filter(job => {
    const text = [job.sample_id, job.id, job.company, job.title, job.city, job.industry, job.direction, job.source_name,
      job.type, job.education, ...arr(job.skills), job.jd_text].join(' ').toLowerCase();
    return (!filters.company || job.company === filters.company)
      && (!filters.direction || jobDirection(job) === filters.direction)
      && (!filters.type || job.type === filters.type)
      && (!filters.city || jobCities(job).includes(filters.city))
      && (!filters.industry || job.industry === filters.industry)
      && (!filters.education || degreeLevel(job.education) === filters.education)
      && (!filters.status || (filters.status === '进行中' ? !CLOSED_STATUSES.includes(job.status) : job.status === filters.status))
      && (!filters.priority || job.priority === filters.priority)
      && (!filters.deadline || (filters.deadline === 'unknown' ? !job.deadline : filters.deadline === 'past'
        ? job.deadline && job.deadline < today() : job.deadline >= today()))
      && (!filters.origin || (filters.origin === 'sample') === Boolean(job.sample_id))
      && query.every(term => text.includes(term));
  });
  if (filters.sort === 'deadline') list.sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  if (filters.sort === 'priority') list.sort((a, b) => PRIOS.indexOf(a.priority) - PRIOS.indexOf(b.priority));
  return list;
}

function newJobFields(fields) {
  return { status: STATUS[0], priority: '中', next_step: '', interview_date: '', ...fields };
}

function addSample(data, sample) {
  const existing = sampleCopy(data, sample.id);
  if (existing) return existing;
  const { id, ...fields } = sample;
  return insert(data, 'jobs', newJobFields({ ...structuredClone(fields), ...sampleMetadata(id) }));
}

function comparePicker(jobs, sampleMode) {
  openModal('选择要对比的岗位', `<p class="form-hint">选择 2–4 个岗位。</p><div class="selection-list">
    ${jobs.map(job => `<label><input type="checkbox" name="compare_id" value="${job.id}">
      <span>${esc(job.company || '公司待确认')} · ${esc(job.title || '岗位待确认')}</span></label>`).join('')}</div>`,
    submit('查看对比', 'compare-jobs'), true, { sampleMode, allowed: jobs.map(job => job.id) });
}

function compareJobs(jobs) {
  const display = value => Array.isArray(value)
    ? (value.length ? `<ul>${value.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : '待补充')
    : esc(value || '待补充');
  const rows = [
    ['岗位方向', job => job.direction], ['招聘类型', job => job.type], ['城市', job => job.city],
    ['薪资', job => job.salary], ['学历', job => job.education], ['届别或毕业时间', job => job.graduation],
    ['截止日期', job => job.deadline && (job.deadline < today() ? '已过期 · ' : '') + job.deadline],
    ['优先级', job => job.priority], ['进度与结果', job => [job.status, job.application_result].filter(Boolean).join(' · ')],
    ['硬性要求', job => arr(job.hard_requirements)], ['待确认信息', job => arr(job.pending_info)],
    ['已采纳的匹配结论', job => job.match?.summary || '尚未采纳'],
    ['已记录的缺口', job => arr(job.match?.gaps).map(gap => typeof gap === 'string' ? gap : gap.point).filter(Boolean)],
  ];
  openModal('岗位对比', `<div class="tbl-wrap"><table class="tbl compare-table"><thead><tr><th scope="col">对比维度</th>
    ${jobs.map(job => `<th scope="col">${esc(job.company)}<br>${esc(job.title)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([label, read]) => `<tr><th scope="row">${label}</th>
      ${jobs.map(job => `<td>${display(read(job))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, '', true);
}

function similarReviews(job, data) {
  const references = data.jobs.filter(item => item.id !== job.id &&
    (job.company && item.company === job.company || jobDirection(job) && jobDirection(item) === jobDirection(job)));
  const ids = new Set([job.id, ...references.map(item => item.id)]);
  return data.interviews.filter(review => ids.has(review.job_id) || (job.company && review.company === job.company))
    .filter(review => review.analysis?.questions?.length || review.evaluation?.action_items?.length).slice(0, 5);
}

function jobTopics(job) {
  const categoryAndSpecialty = (job.direction || '').split(/[（(）)\/]/).filter(Boolean);
  const knownTopics = ['内容策划', '数据分析', '用户研究', '内容运营', '产品设计', '市场调研',
    '数据看板', '看板', '数据埋点', '行业研究', '项目管理', '行为面试', '接口设计', '统计分析'];
  const description = [job.title, ...arr(job.responsibilities), ...arr(job.qualifications), ...arr(job.hard_requirements)].join(' ');
  const relevantTopics = knownTopics.filter(topic => description.includes(topic));
  return [...new Set([...categoryAndSpecialty, ...relevantTopics, ...arr(job.skills),
    ...arr(job.hard_requirements).flatMap(text => text.match(/[a-z][a-z0-9+#.-]{1,}/gi) || []),
    ...arr(job.match?.gaps).map(gap => typeof gap === 'string' ? gap : gap.point),
    ...arr(job.qualifications).flatMap(text => text.match(/[a-z][a-z0-9+#.-]{1,}/gi) || [])]
    .filter(term => term && term.length >= 2).map(term => term.toLowerCase()))];
}

function relatedKnowledge(job, data, reviews) {
  const terms = jobTopics(job);
  const reviewIds = new Set(reviews.map(review => review.id));
  return data.knowledge.map(entry => {
    const content = [entry.title, entry.content, entry.direction].join(' ').toLowerCase();
    const matched = terms.filter(term => content.includes(term));
    const relatedReview = reviewIds.has(entry.interview_id);
    const sameDirection = jobDirection(job) && jobDirection(entry) === jobDirection(job);
    return { entry, score: matched.length + (relatedReview ? 5 : 0) + (sameDirection ? 3 : 0),
      reason: [relatedReview && '相关岗位复盘', sameDirection && '相同岗位方向', ...matched.slice(0, 3)].filter(Boolean).join(' · ') };
  }).filter(item => item.score).sort((a, b) => b.score - a.score).slice(0, 6);
}

function prepSuggestions(job, data) {
  const row = (key, title, detail, priority, extra = {}) => ({ key, title, detail, priority, ...extra });
  const reviews = similarReviews(job, data);
  const resume = data.resumes.find(item => item.id === job.resume_id);
  const prepDate = (job.interview_date || '').slice(0, 10);
  const due = validDate(prepDate) && prepDate >= today() ? prepDate : '';
  const gaps = arr(job.match?.gaps).map(gap => typeof gap === 'string' ? gap : gap.point).filter(Boolean).slice(0, 3);
  const tasks = [
    ...gaps.map(gap => row('gap:' + gap, '练习或核实：' + gap, '来自已采纳的人岗匹配，准备真实的证明或向招聘方核实。', '高')),
    resume && row('resume:' + resume.id, '复练所用简历：' + resume.name, '选一段真实经历，练习说明行动、结果和可核实的细节。', '高'),
    ...arr(job.hard_requirements).filter(req => !gaps.includes(req)).slice(0, gaps.length ? 1 : 2)
      .map(req => row('check:' + req, '核实要求：' + req, '对照岗位说明和个人档案，准备能核实的直接依据。', '高')),
    ...arr(job.responsibilities).slice(0, 2)
      .map(req => row('question:' + req, '练习：' + req.slice(0, 44) + (req.length > 44 ? '…' : ''), req, '中')),
    ...relatedKnowledge(job, data, reviews).slice(0, 3).map(({ entry, reason }) =>
      row('knowledge:' + entry.id, '复习：' + entry.title, reason, '中', { knowledge_id: entry.id })),
    ...reviews.flatMap(review => arr(review.evaluation?.action_items).slice(0, 1).map(action =>
      row('review:' + review.id + ':' + action, action, '来自相似岗位的面试复盘。', '中', { interview_id: review.id }))).slice(0, 2),
  ].filter(Boolean);
  return [...new Map(tasks.map(task => [task.key, { ...task, due }])).values()];
}

function sortedTasks(tasks) {
  return [...arr(tasks)].sort((a, b) => Number(Boolean(a.completed)) - Number(Boolean(b.completed))
    || (a.due || '9999').localeCompare(b.due || '9999') || PRIOS.indexOf(a.priority) - PRIOS.indexOf(b.priority));
}

function prepPage(id) {
  const job = jobById(id);
  if (!job) return '<section class="card"><p>岗位已不存在。</p></section>';
  const tasks = sortedTasks(job.preparation);
  const reviews = similarReviews(job, S);
  const knowledge = relatedKnowledge(job, S, reviews);
  const resume = S.resumes.find(item => item.id === job.resume_id);
  return `<section class="card"><div class="detail-head"><div><h2>${esc(job.company)} · ${esc(job.title)}</h2>
    <p class="meta">${job.interview_date ? '面试安排 ' + esc(job.interview_date.replace('T', ' ')) : '面试时间待安排'}${job.sample_id ? ' · 测试副本' : ''}</p></div>
    ${button('返回岗位详情', 'open-position', id)}</div>
    ${resume ? `<div class="btn-row prep-actions"><span>所用简历 · ${esc(resume.name)}</span>${button('查看简历正文', 'view-resume', resume.id)}</div>`
      : '<p class="hint">可在岗位详情关联实际使用的简历，准备时可直接查看。</p>'}
  </section>
  <section class="card"><div class="detail-head"><div><h2>准备清单</h2><p class="meta">${tasks.filter(task => task.completed).length} / ${tasks.length} 项已完成</p></div>
    <div class="btn-row">${button('新增任务', 'edit-prep-task', id)}${button('生成任务建议', 'suggest-prep', id, 'primary')}</div></div>
    ${tasks.map(task => `<div class="prep-task"><label class="task-check"><input type="checkbox" data-act="toggle-task" data-id="${id}" data-task="${task.id}" ${task.completed ? 'checked' : ''}>
      <span><strong>${esc(task.title)}</strong><span class="meta">${esc([task.priority && '优先级 ' + task.priority, task.due && '截止 ' + task.due].filter(Boolean).join(' · '))}</span></span></label>
      ${task.detail ? `<p>${esc(task.detail)}</p>` : ''}<div class="btn-row">
      <button class="btn sm" data-act="edit-prep-task" data-id="${id}" data-task="${task.id}">编辑任务</button>
      ${task.knowledge_id && S.knowledge.some(item => item.id === task.knowledge_id) ? button('打开资料', 'view-knowledge', task.knowledge_id, 'sm') : ''}
      ${task.interview_id && S.interviews.some(item => item.id === task.interview_id) ? button('查看复盘', 'open-review', task.interview_id, 'sm') : ''}</div></div>`).join('') ||
      '<p class="empty">暂无准备任务。可手动添加，或从岗位要求、简历和以往复盘生成建议。</p>'}
  </section>
  <div class="grid g2"><section class="card"><h2>相关学习资料</h2>${knowledge.length ? knowledge.map(({ entry, reason }) =>
    `<div class="prep-resource"><strong>${esc(entry.title)}</strong><p class="meta">${esc(reason)}</p>${button('打开资料', 'view-knowledge', entry.id, 'sm')}</div>`).join('') : '<p class="empty">知识库暂无相关条目。</p>'}</section>
  <section class="card"><h2>以前的相关面试</h2>${reviews.length ? reviews.map(review => `<div class="prep-resource">
    <strong>${esc([review.company, review.round].filter(Boolean).join(' · '))}</strong>
    ${arr(review.analysis?.questions).slice(0, 3).map(question => `<p class="meta">${esc(question.q)}</p>`).join('')}
    ${button('查看复盘', 'open-review', review.id, 'sm')}</div>`).join('') : '<p class="empty">暂无可复用的面试问题或改进任务。</p>'}</section></div>`;
}

function prepTaskModal(job, task = {}) {
  openModal(task.id ? '编辑准备任务' : '新增准备任务', `
    ${field('任务', 'title', task.title, { required: true })}
    ${field('说明', 'detail', task.detail, { type: 'textarea' })}
    <div class="f2">${field('优先级', 'priority', '', { choices: options(PRIOS, task.priority || '中') })}
    ${field('截止日期', 'due', task.due, { type: 'date' })}</div>
    ${field('关联知识条目', 'knowledge_id', '', { choices: '<option value="">不关联</option>' + S.knowledge.map(item =>
      `<option value="${item.id}" ${item.id === task.knowledge_id ? 'selected' : ''}>${esc(item.title)}</option>`).join('') })}`,
    (task.id ? button('删除任务', 'ask-remove-prep', '', 'danger') : '') + submit('保存任务', 'save-prep-task'),
    false, { jobId: job.id, taskId: task.id });
}

function profileResumeModal(raw = '') {
  openModal('用现有简历建立档案', `
    <p class="form-hint">粘贴正文或读取 UTF-8 文本文件。下一步可编辑提取内容并保存简历原文。</p>
    ${field('简历正文', 'raw', raw, { required: true, type: 'textarea', rows: 12 })}
    ${field('选择 TXT / Markdown 简历', 'jd_file', '', { type: 'file', extra: 'accept=".txt,.md,.markdown,text/plain,text/markdown"' })}`,
    submit('提取档案字段', 'parse-profile-resume'), true);
}

function reviewProfileResume(raw) {
  const fields = { name: '', school: '', major: '', grade: '', skills: '', experiences: [] };
  const aliases = { 姓名: 'name', 学校: 'school', 院校: 'school', 专业: 'major', 届别: 'grade', 技能: 'skills', 技能标签: 'skills', 专业技能: 'skills' };
  let inExperience = false;
  for (const rawLine of lines(raw)) {
    const line = rawLine.replace(/^#{1,6}\s*|^[-*•]\s*/, '');
    const known = line.match(/^(姓名|学校|院校|专业|届别|技能|技能标签|专业技能)\s*[:：]\s*(.+)$/);
    if (known) {
      fields[aliases[known[1]]] = known[2];
      inExperience = false;
    } else if (/^(实习经历|项目经历|工作经历|实践经历)\s*[:：]?$/.test(line)) {
      inExperience = true;
    } else if (/^(教育背景|自我评价|作品|技能|奖励|证书|求职意向)\s*[:：]?$/.test(line)) {
      inExperience = false;
    } else if (inExperience) fields.experiences.push(line);
  }
  openModal('核对档案与简历原文', `
    <p class="form-hint">填写的基本字段会更新档案，技能和经历会追加。每行经历将作为一条素材，正文会完整保存在简历中心。</p>
    <div class="f2">${field('姓名', 'name', fields.name)}${field('学校', 'school', fields.school)}
    ${field('专业', 'major', fields.major)}${field('届别', 'grade', fields.grade)}</div>
    ${field('技能（逗号分隔）', 'skills', fields.skills)}
    ${field('经历标题（每行一条，可修改）', 'experiences', fields.experiences.join('\n'), { type: 'textarea' })}
    ${field('简历名称', 'resume_name', '导入的简历', { required: true })}
    ${field('保留的简历正文', 'content', raw, { type: 'textarea', rows: 8, required: true })}`,
    submit('保存档案和简历', 'save-profile-resume'), true);
}
