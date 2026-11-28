'use strict';

/* ---------------- 页面：工作台 ---------------- */
function homePage() {
  const active = S.jobs.filter(job => !CLOSED_STATUSES.includes(job.status));
  const due = active.filter(job => job.deadline).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 5);
  const interviewing = active.filter(job => job.interview_date && job.interview_date.slice(0, 10) >= today())
    .sort((a, b) => a.interview_date.localeCompare(b.interview_date)).slice(0, 5);
  const next = active.filter(job => job.next_step).slice(0, 5);
  const tasks = active.flatMap(job => sortedTasks(job.preparation).filter(task => !task.completed).map(task => ({ job, task })))
    .sort((a, b) => (a.task.due || '9999').localeCompare(b.task.due || '9999') || PRIOS.indexOf(a.task.priority) - PRIOS.indexOf(b.task.priority)).slice(0, 5);
  const reviews = S.interviews.filter(review => review.status !== '已复盘').slice(0, 5);
  const statIcons = { jobs: 'briefcase', resumes: 'file-text', knowledge: 'library' };
  const stat = (count, label, page, filter = '') => `<button class="stat" data-act="goto" data-page="${page}" data-filter="${filter}">
    <span class="stat-top"><span class="l">${label}</span>${icon(statIcons[page] || 'layout-dashboard')}</span>
    <span class="n">${count}</span><span class="stat-link">打开${label}</span></button>`;
  const date = new Date();
  const weekday = new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(date);
  const link = (job, detail, badge, overdue = false) => `<button class="agenda-row" data-act="goto" data-page="job" data-id="${job.id}">
    <span><strong>${esc(job.company || '公司待确认')} · ${esc(job.title || '岗位待确认')}</strong>
    <span class="meta">${esc(detail)}${job.sample_id ? ' · 测试副本' : ''}</span></span>${badge ? `<span class="badge ${overdue ? 'b-red' : 'b-blue'}">${esc(badge)}</span>` : ''}</button>`;
  return `<section class="overview">
    <time class="overview-date" datetime="${today()}"><span class="day">${String(date.getDate()).padStart(2, '0')}</span>
      <span class="month">${date.getMonth() + 1} 月 · ${weekday}</span></time>
    <div class="overview-copy"><h2>今天要跟进什么？</h2>
      <p>${active.length ? `当前有 ${active.length} 个岗位进行中。优先处理临近截止、面试安排和下一步待办。` : '从导入一个岗位开始，后续截止、简历和面试安排会在这里汇总。'}</p></div>
    <div class="btn-row"><button class="btn primary" data-act="open-import">导入岗位</button>
    <button class="btn" data-act="new-interview">记录面试</button></div>
  </section>
  <div class="grid g4 summary">
    ${stat(S.jobs.length, '岗位库', 'jobs')}${stat(active.length, '进行中', 'jobs', '进行中')}
    ${stat(S.resumes.length, '简历版本', 'resumes')}${stat(S.knowledge.length, '知识条目', 'knowledge')}
  </div>
  <div class="grid g2">
    <section class="card"><h2>投递截止</h2>
      ${due.length ? due.map(job => link(job, job.status, job.deadline < today() ? `已过期 ${job.deadline}` : job.deadline, job.deadline < today())).join('') : '<div class="empty">暂无待跟进的截止日期。</div>'}
    </section>
    <section class="card"><h2>面试安排</h2>
      ${interviewing.length ? interviewing.map(job => link(job, job.city || job.status, job.interview_date.replace('T', ' '))).join('') : '<div class="empty">暂无即将到来的面试。</div>'}
    </section>
    <section class="card"><h2>下一步待办</h2>
      ${next.length ? next.map(job => link(job, job.next_step, '')).join('') : '<div class="empty">暂无待办。可在岗位详情添加下一步。</div>'}
    </section>
    <section class="card"><h2>准备任务</h2>
      ${tasks.length ? tasks.map(({ job, task }) => `<button class="agenda-row" data-act="goto" data-page="prep" data-id="${job.id}">
        <span><strong>${esc(task.title)}</strong><span class="meta">${esc(job.company)} · ${esc(job.title)}</span></span>
        <span class="badge b-blue">${esc(task.due || task.priority)}</span></button>`).join('') : '<div class="empty">暂无待完成的准备任务。</div>'}
    </section>
    <section class="card"><h2>待完成的复盘</h2>
      ${reviews.length ? reviews.map(review => `<button class="agenda-row" data-act="goto" data-page="interview" data-id="${review.id}"><span><strong>${esc(review.company || '未关联岗位')} · ${esc(review.round)}</strong><span class="meta">${esc(review.date || '日期待补')}</span></span><span class="badge b-amber">${esc(review.status)}</span></button>`).join('') : '<div class="empty">暂无待完成的复盘。</div>'}
    </section>
  </div>`;
}

/* ---------------- 页面：岗位库（合并收集箱） ---------------- */
function jobsPage(sampleMode = false) {
  const filters = sampleMode ? UI.sampleFilter : UI.filter;
  const jobs = sampleMode ? JD_SAMPLES.jobs : S.jobs;
  const list = filteredJobs(jobs, filters);
  const values = getter => [...new Set(jobs.flatMap(job => getter(job)).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'zh-CN'));
  const select = (label, key, choices) =>
    `<select aria-label="${label}" data-act="job-filter" data-k="${key}">${options(['', ...choices], filters[key], '全部' + label)}</select>`;
  const extraOptions = (label, key, choices) => `<select aria-label="${label}" data-act="job-filter" data-k="${key}">
    ${choices.map(([value, title]) => `<option value="${value}" ${filters[key] === value ? 'selected' : ''}>${title}</option>`).join('')}</select>`;
  const newSamples = sampleMode ? list.filter(sample => !sampleCopy(S, sample.id)).length : 0;
  return `
  ${sampleMode ? `<section class="overview samples-overview"><div><h2>招聘 JD 测试样本</h2>
    <p>${JD_SAMPLES.jobs.length} 条 · ${JD_SAMPLES.collectedOn ? '采集于 ' + esc(JD_SAMPLES.collectedOn) : '可公开的虚构示例'} · 仅供原型测试</p>
    <p>可直接查看和试解析。添加到岗位库后可试跑完整流程。</p></div>
    <div class="btn-row"><button class="btn primary" data-act="copy-filtered-samples" ${newSamples ? '' : 'disabled'}>添加当前结果（${newSamples}）</button></div></section>` : ''}
  <section class="card job-toolbar">
    <div class="btn-row toolbar-main">
      <input type="search" aria-label="搜索岗位" placeholder="搜索公司、岗位或 JD" value="${esc(filters.q || '')}" data-act="job-search">
      <div class="btn-row">
        <button class="btn" data-act="open-compare" ${list.length < 2 ? 'disabled' : ''}>比较岗位</button>
        ${sampleMode ? '' : button('手动新增', 'edit-job') + button('导入岗位', 'open-import', '', 'primary')}
      </div>
    </div>
    <div class="btn-row job-filters">
      ${select('公司', 'company', values(job => job.company))}
      ${select('方向', 'direction', values(jobDirection))}
      ${select('招聘类型', 'type', values(job => job.type))}
      ${select('城市', 'city', values(jobCities))}
      ${select('行业', 'industry', values(job => job.industry))}
      ${select('学历要求', 'education', DEGREES.filter(level => jobs.some(job => degreeLevel(job.education) === level)))}
      ${extraOptions('截止状态', 'deadline', [['', '全部截止状态'], ['upcoming', '未到期'], ['past', '已过期'], ['unknown', '日期待核实']])}
      ${sampleMode ? '' : select('进度', 'status', ['进行中', ...STATUS]) + select('优先级', 'priority', PRIOS)
        + extraOptions('记录来源', 'origin', [['', '全部记录来源'], ['personal', '我的录入'], ['sample', '测试副本']])}
      ${extraOptions('排序', 'sort', (sampleMode ? [['', '按样本编号'], ['deadline', '按截止日期']]
        : [['', '按最近更新'], ['deadline', '按截止日期'], ['priority', '按优先级']]))}
    </div>
    <div class="btn-row toolbar-main"><p class="hint"><strong>${list.length} / ${jobs.length}</strong> 个${sampleMode ? '样本' : '岗位'}</p>
      ${Object.values(filters).some(Boolean) ? button('清除筛选', 'clear-job-filters', '', 'sm') : ''}</div>
  </section>
  <div>${list.length ? list.map(job => jobCard(job, sampleMode)).join('') : `<div class="card"><div class="empty">${jobs.length
    ? '没有符合筛选条件的岗位。' : '暂无岗位。可以手动新增、导入 JD，或从样本库添加测试岗位。'}</div></div>`}</div>`;
}

function jobCard(job, sampleMode = false) {
  const copied = sampleMode && sampleCopy(S, job.id);
  const stColor = CLOSED_STATUSES.includes(job.status) ? 'b-gray' : job.status === '面试' ? 'b-blue' : 'b-teal';
  const demo = sampleMode || job.sample_id;
  return `<div class="item clickable" data-act="goto" data-page="${sampleMode ? 'sample' : 'job'}" data-id="${job.id}">
    <div class="head"><div><div class="t">${esc(job.company || '公司待确认')} · ${esc(job.title || '岗位待确认')}</div>
    <div class="meta">${esc([job.direction || '未分类', job.type, job.city || '城市待定', job.industry].filter(Boolean).join(' · '))}</div>
    ${job.deadline ? `<div class="meta">${job.deadline < today() ? '已过期 · ' : '投递截止 · '}${esc(job.deadline)}</div>` : ''}</div>
    <div class="record-labels">
      ${demo ? `<span class="badge b-gray">${sampleMode ? esc(job.id) + ' · 测试样本' : '测试副本'}</span>` : ''}
      ${sampleMode ? (copied ? '<span class="badge b-teal">已添加</span>' : '') :
        `<span class="badge ${stColor}">${esc(job.status)}</span><div class="meta">优先级 ${esc(job.priority)}</div>`}</div></div>
    ${job.match?.summary ? `<div class="body">匹配结论 · ${esc(job.match.summary)}</div>` : ''}
  </div>`;
}

function jobDetail(id, sampleMode = false) {
  const job = sampleMode ? sampleById(id) : jobById(id);
  if (!job) return '<div class="card"><div class="empty">岗位不存在</div></div>';
  const copied = sampleMode ? sampleCopy(S, id) : null;
  const applyUrl = sampleMode ? '' : buildApplyUrl(job);
  const match = job.match;
  const interviews = sampleMode ? [] : S.interviews.filter(review => review.job_id === id);
  const source = safeUrl(job.source_link);
  const collectedOn = sampleMode ? JD_SAMPLES.collectedOn : job.sample_collected_on;
  const fields = [
    ['行业', job.industry], ['学历门槛', job.education], ['毕业届别或时间', job.graduation],
    ['招聘安排', job.recruitment_detail], ['薪资', job.salary], ['信息来源', job.source_name],
    ['投递截止', job.deadline && (job.deadline < today() ? '已过期 · ' : '') + job.deadline],
  ];
  const block = (title, rows, empty = '未记录') => `<section class="job-checks"><h3>${title}</h3>
    ${arr(rows).length ? `<ul>${rows.map(row => `<li>${esc(row)}</li>`).join('')}</ul>` : `<p class="hint">${empty}</p>`}</section>`;
  return `
  <section class="card"><div class="detail-head"><div>
    <h2>${esc(job.company || '公司待确认')} · ${esc(job.title || '岗位待确认')}</h2>
    <p class="meta">${esc([job.direction, job.type, job.city].filter(Boolean).join(' · '))}</p></div>
    <div class="record-labels">
      ${sampleMode || job.sample_id ? `<span class="badge b-gray">${esc(sampleMode ? id + ' · 测试样本' : job.sample_id + ' · 测试副本')}</span>` : ''}
      ${sampleMode ? '' : `<span class="badge b-blue">${esc(job.status || '待投递')}</span>`}</div></div>
    <div class="btn-row prep-actions">
      ${sampleMode ? (copied ? button('打开测试副本', 'open-position', copied.id, 'primary')
        : button('添加到岗位库', 'copy-sample', id, 'primary')) + button('用此 JD 试解析', 'parse-sample', id)
        + button('试做人岗匹配', 'preview-sample-match', id)
      : `${applyUrl ? `<a class="btn" href="${esc(applyUrl)}" target="_blank" rel="noopener noreferrer">${safeUrl(job.apply_url) ? '前往投递' : source ? '打开来源' : '搜索岗位'}</a>` : ''}
        ${button('编辑岗位', 'edit-job', id)}${button('人岗匹配', 'ai-match', id)}
        <button class="btn" data-act="goto" data-page="resumes" data-job="${id}">为此岗位定制简历</button>
        <button class="btn primary" data-act="goto" data-page="prep" data-id="${id}">面试准备</button>
        ${button('删除', 'del-job', id, 'danger')}`}</div>
    ${sampleMode || job.sample_id ? `<p class="hint prep-actions">${collectedOn ? '采集于 ' + esc(collectedOn) + '。渠道与日期按样本明细保留。' : '测试示例。'}</p>` : ''}
  </section>
  <div class="grid g2"><section class="card"><h2>结构化岗位信息</h2>
    <dl class="job-facts">${fields.filter(([, value]) => value).map(([key, value]) => `<dt>${key}</dt><dd>${esc(value)}</dd>`).join('')}
      ${!job.deadline ? '<dt>投递截止</dt><dd>日期待核实</dd>' : ''}
      ${source ? `<dt>来源链接</dt><dd><a href="${esc(source)}" target="_blank" rel="noopener noreferrer">查看来源</a></dd>` : ''}</dl>
    ${block('硬性条件', job.hard_requirements)}${block('招聘方待确认信息', job.pending_info, '暂无待确认条目')}
    ${arr(job.source_notes).length ? block('渠道已注明', job.source_notes) : ''}
  </section><section class="card"><h2>职责与任职要求</h2>
    ${block('岗位职责', job.responsibilities)}
    ${arr(job.qualifications).length ? block('任职要求与优先项', job.qualifications) : ''}
    ${arr(job.skills).length ? block('技能关键词', job.skills) : ''}
    <details class="job-raw"><summary>查看 JD 原文</summary><div class="resume-content">${esc(job.jd_text || '（无）')}</div></details>
    </section></div>
  ${sampleMode ? '' : `
  <section class="card"><h2>投递跟进</h2><div class="grid g2 progress-fields">
    ${field('状态', 'status', '', { choices: options(STATUS, job.status || STATUS[0]), extra: 'data-job-progress' })}
    ${field('优先级', 'priority', '', { choices: options(PRIOS, job.priority || '中'), extra: 'data-job-progress' })}
    ${field('结果', 'application_result', '', { choices: options(APPLICATION_RESULTS, job.application_result || '未记录'), extra: 'data-job-progress' })}
    ${field('所用简历', 'resume_id', '', { choices: '<option value="">未关联</option>' + S.resumes.map(resume => `<option value="${resume.id}" ${job.resume_id === resume.id ? 'selected' : ''}>${esc(resume.name)}</option>`).join(''), extra: 'data-job-progress' })}
    ${field('下一步待办', 'next_step', job.next_step, { extra: 'data-job-progress' })}
    ${field('面试安排', 'interview_date', (job.interview_date || '').replace(' ', 'T').slice(0, 16), { type: 'datetime-local', extra: 'data-job-progress' })}
    </div>
    ${field('结果或归档备注（按已知信息记录）', 'outcome_note', job.outcome_note, { type: 'textarea', rows: 2, extra: 'data-job-progress' })}
    ${button('保存跟进', 'save-job-progress', id, 'primary')}
    ${arr(job.activity).length ? `<details class="job-raw"><summary>查看进度历史</summary><ol class="history-list">${[...job.activity].reverse().map(entry =>
      `<li><span class="meta">${fmt(entry.at)}</span> <strong>${esc([entry.status, entry.result].filter(Boolean).join(' · '))}</strong>
      ${entry.note ? `<p>${esc(entry.note)}</p>` : ''}</li>`).join('')}</ol></details>` : ''}</section>
  <section class="card"><h2>人岗匹配</h2>
    ${match ? matchHtml(match) + `<p class="meta prep-actions">结论已于 ${fmt(match.confirmed_at)} 采纳</p>`
      : '<p class="empty">暂无已采纳的分析。录入个人档案与岗位要求后，可以逐项核对证据。</p>'}</section>
  <section class="card"><h2>关联面试（${interviews.length}）</h2>
    ${interviews.map(review => `<button class="agenda-row" data-act="goto" data-page="interview" data-id="${review.id}">
      <span><strong>${esc(review.round)}</strong><span class="meta">${esc(review.date)}</span></span><span>${esc(review.result)}</span></button>`).join('')}
    <div class="prep-actions"><button class="btn sm" data-act="new-interview" data-job="${id}">记录面试</button></div></section>`}`;
}

function matchHtml(m) {
  const sec = (title, items, gap) => `<div class="res-sec"><h4>${title}</h4>${arr(items).length ? arr(items).map(x => {
    if (typeof x === 'string') return `<div class="res-line ${gap ? 'gap' : ''}">${esc(x)}</div>`;
    return `<div class="res-line ${gap ? 'gap' : ''}">${esc(x.point || '')}${x.evidence ? `<span class="ev">依据：${esc(x.evidence)}</span>` : ''}</div>`;
  }).join('') : '<div class="small muted">（无）</div>'}</div>`;
  return `<div class="res-line">${esc(m.summary || '')}</div>
    ${sec('可复用优势', m.advantages)}${sec('待核实的要求', m.gaps, 1)}
    ${sec('硬性条件核实', m.hard_conditions)}${sec('待确认信息', m.pending_info, 1)}
    ${m.priority_suggestion ? `<div class="res-sec"><h4>优先级建议</h4><div class="res-line">${esc(m.priority_suggestion)}</div></div>` : ''}
    ${m.disclaimer ? `<div class="disclaimer">${esc(m.disclaimer)}</div>` : ''}`;
}

/* ---------------- 页面：简历 ---------------- */
function resumesPage() {
  const preJob = UI.jobForResume ? jobById(UI.jobForResume) : null;
  return `
  <div class="card"><div class="btn-row" style="justify-content:space-between">
    <p class="hint">首份简历作为只读原版保留。修订和投递会各自生成版本。</p>
    <button class="btn primary" data-act="new-resume">+ 新建简历</button></div>
  </div>
  ${preJob ? `<div class="notice info"><div>目标岗位：<b>${esc(preJob.company)} · ${esc(preJob.title)}</b>。可以新建简历，或基于已有版本生成草稿。</div></div>` : ''}
  ${S.resumes.length ? S.resumes.map(r => `
    <div class="item"><div class="head"><div><div class="t">${esc(r.name || '简历')} <span class="badge b-gray">v${esc(r.version || 1)}</span></div>
    <div class="meta">${KIND_LABEL[r.kind] || '简历'} · ${esc(r.direction || '通用')}${r.job_id && jobById(r.job_id) ? ' · 面向 ' + esc(jobById(r.job_id).company) : ''} · ${fmt(r.created_at)}</div></div>
    <span class="badge ${r.confirmed ? 'b-teal' : 'b-amber'}">${r.confirmed ? '已确认' : '草稿'}</span></div>
    <div class="foot">
      <button class="btn sm" data-act="view-resume" data-id="${r.id}">查看正文</button>
      <button class="btn sm primary" data-act="ai-resume" data-id="${r.id}">生成草稿</button>
      <button class="btn sm" data-act="download-resume" data-id="${r.id}">下载文本</button>
      <button class="btn sm" data-act="edit-resume" data-id="${r.id}">新建修订版</button>
      ${r.kind !== 'sent' ? `<button class="btn sm" data-act="mark-sent" data-id="${r.id}">创建投递版</button>` : ''}
      ${r.kind !== 'original' ? `<button class="btn sm danger" data-act="del-resume" data-id="${r.id}">删除</button>` : ''}
    </div></div>`).join('') : '<div class="card"><div class="empty">还没有简历。新建一份，或先在「个人档案」补充经历，再生成方向基础版。</div></div>'}`;
}
function resumeViewModal(r) {
  openModal(r.name || '简历正文', `
    <p class="meta">${KIND_LABEL[r.kind] || '简历'} · v${esc(r.version || 1)} · ${fmt(r.created_at)}</p>
    <div class="resume-content">${esc(r.content || '（正文为空）')}</div>`,
    button('下载文本', 'download-resume', r.id), true);
}

/* ---------------- 页面：面试复盘 ---------------- */
function interviewsPage() {
  return `
  <div class="card"><div class="btn-row" style="justify-content:space-between">
    <p class="hint">记录问题与回答，补充面试结果，再把可复用的内容存入知识库。</p>
    <button class="btn primary" data-act="new-interview">+ 记录面试</button></div>
  </div>
  ${S.interviews.length ? S.interviews.map(i => `
    <div class="item clickable" data-act="goto" data-page="interview" data-id="${i.id}"><div class="head">
    <div><div class="t">${esc(i.company || '未关联岗位')} · ${esc(i.round)}</div>
    <div class="meta">${esc(i.title)} · ${esc(i.date)} · ${esc(i.mode)}</div></div>
    <span class="badge ${i.status === '已复盘' ? 'b-teal' : 'b-amber'}">${esc(i.status)}</span></div>
    <div class="meta" style="margin-top:6px">结果：${esc(i.result)}${i.knowledge_saved ? ' · 已沉淀知识库' : ''}</div></div>`).join('')
    : '<div class="card"><div class="empty">还没有面试记录。面试后趁记忆清晰，把碎片回忆粘贴进来即可。</div></div>'}`;
}
function interviewDetail(id) {
  const i = S.interviews.find(x => String(x.id) === String(id));
  if (!i) return '<div class="card"><div class="empty">复盘记录不存在</div></div>';
  const step = !i.analysis ? 2 : !i.evaluation ? (i.result === '未知' ? 3 : 4) : 5;
  const a = i.analysis, ev = i.evaluation;
  return `
  <div class="card"><div class="detail-head">
    <div><h2>${esc(i.company || '未关联岗位')} · ${esc(i.round)}</h2><div class="meta" style="margin-top:6px">${esc(i.title)} · ${esc(i.date)} · ${esc(i.mode)}</div></div>
    <span class="badge b-blue">${esc(i.status)}</span></div>
    <div class="steps" style="margin-top:16px">${['记录回忆', '提取问题', '补充结果', '评估建议', '沉淀'].map((s, idx) => `<div class="step ${i.knowledge_saved || idx + 1 < step ? 'done' : idx + 1 === step ? 'on' : ''}">${s}</div>`).join('')}</div>
    <div class="btn-row">
      <button class="btn" data-act="new-interview" data-id="${i.id}">编辑记录</button>
      <button class="btn primary" data-act="ai-analyze" data-id="${i.id}">提取问题与回答</button>
      <button class="btn danger" data-act="del-interview" data-id="${i.id}">删除</button>
    </div></div>
  <div class="card"><h3>面试回忆原文</h3><div class="small" style="white-space:pre-wrap;max-height:260px;overflow-y:auto">${esc(i.raw_memory || '（空）')}</div></div>
  <div class="card"><h3>问题、回答与思路</h3>
    ${a ? `<div class="res-line">${esc(a.summary || '')}</div>
      ${arr(a.questions).map(q => `<div class="diff" style="margin-top:10px">
        <div><b>问：${esc(q.q)}</b> <span class="badge ${q.confidence === '低' ? 'b-amber' : 'b-gray'}">置信度 ${esc(q.confidence || '—')}</span></div>
        <div style="margin-top:6px"><span class="muted small">我的回答：</span>${esc(q.my_answer || '（未记录）')}</div>
        ${q.idea ? `<div class="after"><span class="small muted">回答思路：</span>${esc(q.idea)}</div>` : ''}
        ${q.stuck ? `<div class="small" style="color:#b42318;margin-top:4px">卡点：${esc(q.stuck)}</div>` : ''}
        ${q.feedback ? `<div class="small" style="margin-top:4px">面试官反馈：${esc(q.feedback)}</div>` : ''}
      </div>`).join('')}
      ${arr(a.missing).length ? `<div class="res-sec"><h4>建议补充</h4>${arr(a.missing).map(x => `<div class="res-line gap">${esc(x)}</div>`).join('')}</div>` : ''}
      ${a.disclaimer ? `<div class="disclaimer">${esc(a.disclaimer)}</div>` : ''}`
    : '<div class="empty">可按「问：」「答：」「卡点：」「反馈：」分行录入回忆，便于提取。</div>'}
  </div>
  <div class="card"><h3>面试结果</h3>
    <div class="f2"><div class="field"><label>面试结果</label><select data-act="iv-field" data-id="${i.id}" data-k="result">${['未知', '等待中', '进入下一轮', '通过', '未通过'].map(r => `<option ${i.result === r ? 'selected' : ''}>${r}</option>`).join('')}</select><div class="tip">等待/未知不等于失败；结果不明时不强行归因</div></div></div>
  </div>
  <div class="card"><h3>发挥评估与发展建议</h3>
    <div class="btn-row" style="margin-bottom:10px"><button class="btn primary" data-act="ai-evaluate" data-id="${i.id}" ${!i.analysis ? 'disabled' : ''}>生成评估与建议</button>
    ${!i.analysis ? '<span class="small muted">请先提取并保存问题</span>' : ''}</div>
    ${ev ? `<div class="res-line">${esc(ev.performance || '')}</div>
      ${evList('表现亮点', ev.strengths)}${evList('待改进', ev.improvements, 1)}
      ${evList('发展建议', ev.advice)}${evList('行动清单', ev.action_items)}
      ${ev.disclaimer ? `<div class="disclaimer">${esc(ev.disclaimer)}</div>` : ''}`
    : '<div class="empty">可基于已记录的问题和回答整理练习方向。</div>'}
  </div>
  <div class="card"><h3>保存到知识库</h3>
    <div class="hint">把复盘结论与优质回答存入知识库，供后续面试准备复用。</div>
    <div class="btn-row" style="margin-top:10px"><button class="btn primary" data-act="save-knowledge" data-id="${i.id}" ${!i.evaluation ? 'disabled' : ''}>${i.knowledge_saved ? '更新知识库保存项' : '保存到知识库'}</button></div>
  </div>`;
}
function evList(title, items, gap) {
  return arr(items).length ? `<div class="res-sec"><h4>${title}</h4>${arr(items).map(x => `<div class="res-line ${gap ? 'gap' : ''}">${esc(x)}</div>`).join('')}</div>` : '';
}

/* ---------------- 页面：求职知识库（合并资料库 + 知识库） ---------------- */
function knowledgePage() {
  const f = UI.kfilter || {};
  let list = S.knowledge;
  if (f.type) list = list.filter(k => k.type === f.type);
  if (f.q?.trim()) list = list.filter(k => [k.title, k.content, k.direction].join(' ').toLowerCase().includes(f.q.trim().toLowerCase()));
  const byType = t => S.knowledge.filter(k => k.type === t).length;
  return `
  <div class="card"><div class="btn-row" style="justify-content:space-between">
    <div class="btn-row">
      <input class="knowledge-search" type="search" aria-label="搜索知识库" placeholder="搜索标题、内容或方向" value="${esc(f.q || '')}" data-act="k-search">
      <select aria-label="知识类型筛选" data-act="k-filter"><option value="">全部类型</option>${K_TYPES.map(t => `<option ${f.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    </div>
    <button class="btn primary" data-act="new-knowledge">+ 新增条目</button></div>
    <div class="hint" style="margin-top:8px">统一沉淀：面经、课程、案例、练习题、复盘结论、优质回答与知识笔记。可在面试复盘中将确认后的结论保存到这里。</div>
    <div class="btn-row" style="margin-top:10px">${K_TYPES.map(t => `<span class="tag">${t} ${byType(t)}</span>`).join('')}</div>
  </div>
  ${list.length ? list.map(k => `
    <div class="item"><div class="head"><div><div class="t">${esc(k.title)}</div>
    <div class="meta"><span class="badge ${k.source === 'review' ? 'b-teal' : 'b-gray'}">${k.source === 'review' ? '复盘沉淀' : '手动收藏'}</span> · ${esc(k.type)}${k.direction ? ' · ' + esc(k.direction) : ''} · ${fmt(k.created_at)}</div></div></div>
    <div class="body" style="white-space:pre-wrap">${esc(String(k.content || '').slice(0, 300))}${String(k.content || '').length > 300 ? '…' : ''}</div>
    <div class="foot"><button class="btn sm" data-act="view-knowledge" data-id="${k.id}">查看</button>
    <button class="btn sm" data-act="new-knowledge" data-id="${k.id}">编辑</button><button class="btn sm danger" data-act="del-knowledge" data-id="${k.id}">删除</button></div></div>`).join('')
    : '<div class="card"><div class="empty">暂无符合条件的知识条目。</div></div>'}`;
}

/* ---------------- 页面：个人档案 ---------------- */
function profilePage() {
  const p = S.profile || {};
  const b = p.basic || {}, pref = p.preferences || {};
  return `

  <div class="grid g2">
    <div class="card"><div class="detail-head"><h3>基本信息</h3>${button('从已有简历建立档案', 'import-profile-resume', '', 'sm')}</div>
      <div class="field"><label>姓名</label><input data-p="basic.name" value="${esc(b.name || '')}"></div>
      <div class="field"><label>学校 / 学院</label><input data-p="basic.school" value="${esc(b.school || '')}"></div>
      <div class="f2"><div class="field"><label>届别</label><input data-p="basic.grade" value="${esc(b.grade || '')}" placeholder="2027 届"></div>
      <div class="field"><label>专业</label><input data-p="basic.major" value="${esc(b.major || '')}"></div></div>
      <div class="f2"><div class="field"><label>学历</label><select data-p="basic.education">${options(['', ...DEGREES], b.education, '待补充')}</select></div>
      <div class="field"><label>毕业日期</label><input type="date" data-p="basic.graduation_date" value="${esc(b.graduation_date || '')}"></div></div>
      <h3>求职偏好</h3>
      <div class="field"><label>意向城市（逗号分隔）</label><input data-p="preferences.cities" value="${esc(arr(pref.cities).join('，'))}"></div>
      <div class="field"><label>时间偏好</label><input data-p="preferences.time" value="${esc(pref.time || '')}" placeholder="实习可即时到岗；秋招 2027 届"></div>
    </div>
    <div class="card"><h3>求职方向</h3><div class="hint">可同时探索多个方向</div>
      <div id="dir-list" style="margin:8px 0">${arr(p.directions).map(d => `<span class="tag">${esc(d)}</span>`).join('') || '<span class="muted small">未设置</span>'}</div>
      <div class="field"><label>编辑方向（逗号分隔）</label><input data-p="directions" value="${esc(arr(p.directions).join('，'))}"></div>
      <h3>技能标签</h3>
      <div class="field"><label>技能（逗号分隔）</label><input data-p="skills" value="${esc(arr(p.skills).join('，'))}"></div>
    </div>
  </div>
  <div class="card"><h3>实习 / 项目经历</h3><div class="hint">保留简历未能完整展现的真实素材</div>
    <div id="exp-list">${arr(p.experiences).map((e, idx) => `<div class="item"><div class="t">${esc(e.title)}</div><div class="meta">${esc(e.period)}</div><div class="body">${esc(e.detail)}</div><div class="foot"><button class="btn sm" data-act="edit-profile-item" data-kind="experiences" data-idx="${idx}">编辑</button><button class="btn sm danger" data-act="del-exp" data-idx="${idx}">删除</button></div></div>`).join('') || '<div class="empty">暂无经历</div>'}</div>
    <div class="f2" style="margin-top:10px">
      <div class="field"><label>经历标题</label><input id="exp-title" placeholder="如：校园公众号内容策划"></div>
      <div class="field"><label>时间段</label><input id="exp-period" placeholder="2025.03–2025.06"></div></div>
    <div class="field"><label>具体做了什么（真实细节）</label><textarea id="exp-detail" placeholder="独立负责 3 个栏目，周更 4 篇"></textarea></div>
    <button class="btn sm" data-act="add-exp">+ 添加经历</button>
  </div>
  <div class="card"><h3>作品</h3>
    <div>${arr(p.works).map((w, idx) => `<div class="item"><div class="t">${esc(w.name)}</div><div class="body">${esc(w.note)}</div><div class="foot"><button class="btn sm" data-act="edit-profile-item" data-kind="works" data-idx="${idx}">编辑</button><button class="btn sm danger" data-act="del-work" data-idx="${idx}">删除</button></div></div>`).join('') || '<div class="empty">暂无作品</div>'}</div>
    <div class="f2" style="margin-top:10px"><div class="field"><label>作品名称</label><input id="work-name"></div>
    <div class="field"><label>说明</label><input id="work-note"></div></div>
    <button class="btn sm" data-act="add-work">+ 添加作品</button>
  </div>
  <div class="btn-row" style="position:sticky;bottom:16px"><button class="btn primary" data-act="save-profile">保存档案</button></div>`;
}
