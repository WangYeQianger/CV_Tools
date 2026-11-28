'use strict';

const Store = (() => {
  const KEY = 'career-workbench.v1';
  const DEMO_KEY = KEY + '.demo';
  const FORMAT = 'career-workbench';
  const TABLES = ['jobs', 'resumes', 'interviews', 'knowledge'];
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const text = value => typeof value === 'string';
  const strings = value => Array.isArray(value) && value.every(text);
  const identifier = value => text(value) && /^[\w-]{1,100}$/.test(value);
  const expires = value => text(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const positiveInteger = value => Number.isSafeInteger(value) && value > 0;
  const boolean = value => typeof value === 'boolean';
  const oneOf = (...values) => value => values.includes(value);
  const list = check => value => Array.isArray(value) && value.every(check);
  const record = fields => value => object(value) &&
    Object.entries(fields).every(([key, check]) => value[key] === undefined || check(value[key]));
  const reference = value => value === null || identifier(value);
  const point = record({ point: text, evidence: text });
  const question = record({ q: text, my_answer: text, idea: text, stuck: text, feedback: text, confidence: text });
  const answer = record({ q: text, answer: text });
  const analysis = record({ summary: text, questions: list(question), missing: strings, disclaimer: text });
  const evaluation = record({ performance: text, strengths: strings, improvements: strings, advice: strings,
    action_items: strings, good_answers: list(answer), disclaimer: text });
  const match = record({ summary: text, advantages: list(value => text(value) || point(value)),
    gaps: list(value => text(value) || point(value)), hard_conditions: strings, pending_info: strings,
    priority_suggestion: text, disclaimer: text, confirmed_at: text });
  const nullable = check => value => value === null || check(value);
  const row = fields => record({ id: identifier, created_at: text, updated_at: text, ...fields });
  const activity = record({ at: text, status: text, result: text, note: text });
  const task = row({ key: text, title: text, detail: text, priority: oneOf('高', '中', '低'),
    due: value => value === '' || expires(value), completed: boolean, knowledge_id: reference, interview_id: reference });
  const schemas = {
    jobs: row({ company: text, title: text, direction: text, type: text, city: text,
      deadline: value => value === '' || expires(value), apply_url: text, source_link: text, jd_text: text,
      status: oneOf('待投递', '已投递', '笔试', '面试', '等待结果', '已结束', '已归档'), priority: oneOf('高', '中', '低'),
      next_step: text, interview_date: text, hard_requirements: strings, responsibilities: strings,
      skills: strings, pending_info: strings, resume_id: reference, match: nullable(match),
      sample_id: reference, sample_collection: text, sample_collected_on: text, industry: text, education: text, graduation: text, salary: text, source_name: text,
      recruitment_detail: text, qualifications: strings, source_notes: strings, outcome_note: text,
      application_result: text, activity: list(activity),
      preparation: list(value => task(value) && identifier(value.id)) }),
    resumes: row({ name: text, direction: text, kind: oneOf('original', 'direction', 'job', 'sent'),
      content: text, version: positiveInteger, confirmed: boolean, based_on: reference, root_id: reference, job_id: reference, note: text }),
    interviews: row({ company: text, title: text, job_id: reference, round: text, date: text, mode: text,
      raw_memory: text, result: oneOf('未知', '等待中', '进入下一轮', '通过', '未通过'),
      status: oneOf('待分析', '待补充结果', '已复盘'), analysis: nullable(analysis),
      evaluation: nullable(evaluation), knowledge_saved: boolean }),
    knowledge: row({ type: text, title: text, direction: text, content: text, link: text, source: text,
      interview_id: reference, review_key: text }),
  };
  const profileCheck = record({
    basic: record({ name: text, school: text, grade: text, major: text, education: text, graduation_date: text }),
    preferences: record({ cities: strings, time: text }), directions: strings, skills: strings,
    experiences: list(record({ title: text, period: text, detail: text })),
    works: list(record({ name: text, note: text })),
  });

  function empty() {
    return {
      profile: { basic: {}, preferences: {}, directions: [], skills: [], experiences: [], works: [] },
      settings: { model: '' }, jobs: [], resumes: [], interviews: [], knowledge: [],
    };
  }

  function decode(value) {
    if (!object(value) || value.format !== FORMAT || value.version !== 1 || !object(value.data)) {
      throw new Error('请选择求职工作台导出的第 1 版 JSON 备份');
    }
    const { data } = value;
    if (!profileCheck(data.profile) || !record({ model: text })(data.settings) ||
      !TABLES.every(table => Array.isArray(data[table]) &&
        data[table].every(item => schemas[table](item) && identifier(item.id)) &&
        new Set(data[table].map(item => item.id)).size === data[table].length)) {
      throw new Error('备份记录格式无效，无法读取');
    }
    return {
      profile: { ...empty().profile, ...data.profile },
      settings: { ...empty().settings, ...data.settings },
      ...Object.fromEntries(TABLES.map(table => [table, data[table]])),
    };
  }

  function encode(data) {
    return JSON.stringify({ format: FORMAT, version: 1, data }, null, 2);
  }

  function read(key = KEY, firstRun = empty) {
    const stored = localStorage.getItem(key);
    return stored === null ? firstRun() : decode(JSON.parse(stored));
  }

  function write(data, key = KEY) {
    try {
      localStorage.setItem(key, encode(data));
    } catch (error) {
      if (error.name === 'QuotaExceededError') throw new Error('浏览器存储空间不足，请先备份并清理数据');
      throw error;
    }
    return data;
  }

  function loadBackup(file) {
    if (file.size > 10 * 1024 * 1024) return Promise.reject(new Error('备份文件超过 10 MB'));
    return file.text().then(content => {
      let value;
      try { value = JSON.parse(content.replace(/^\uFEFF/, '')); }
      catch { throw new Error('文件不是有效的 JSON'); }
      return decode(value);
    });
  }

  return { KEY, DEMO_KEY, read, write, encode, loadBackup, empty };
})();
