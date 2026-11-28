'use strict';

const DemoData = (() => {
  function create(reference = new Date()) {
    // Build relative dates once, when this workspace is first saved.
    const day = (offset = 0) => {
      const date = new Date(reference);
      date.setDate(date.getDate() + offset);
      return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map(value => String(value).padStart(2, '0')).join('-');
    };
    const timestamp = offset => new Date(day(offset) + 'T10:00:00').toISOString();
    const row = (id, created, updated, fields) => ({
      id, created_at: timestamp(created), updated_at: timestamp(updated), ...fields,
    });
    const task = (id, title, due, detail, extra = {}) => ({
      id, title, due: day(due), detail, priority: '中', completed: false, ...extra,
    });
    const activity = (offset, status, result, note = '') => ({ at: timestamp(offset), status, result, note });
    const position = (id, created, updated, fields) => row(id, created, updated, {
      source_name: '内置虚构演示数据', status: '待投递', priority: '中', application_result: '未记录', ...fields,
    });

    const profile = {
      basic: {
        name: '林小样', school: '示例大学', major: '信息管理与信息系统', education: '本科',
        grade: day(220).slice(0, 4) + ' 届', graduation_date: day(220),
      },
      directions: ['内容运营', '数据分析', '产品实习'],
      preferences: { cities: ['上海', '杭州'], time: '可每周到岗 4 天，连续实习 4 个月' },
      skills: ['内容策划', 'Excel', 'SQL', '数据看板', '用户访谈'],
      experiences: [
        { title: '校园内容周报', period: '示例学期上半段', detail: '策划并发布 8 篇校园活动内容。用 Excel 对比阅读量和收藏率，每周输出复盘。' },
        { title: '活动报名漏斗分析', period: '示例学期下半段', detail: '用 SQL 汇总 320 条模拟报名记录，检查浏览、点击和提交三个环节的流失。' },
        { title: '图书漂流小程序访谈', period: '示例暑期', detail: '访谈 6 名同学，整理借阅提醒与交接地点的需求，制作两版流程原型。' },
      ],
      works: [
        { name: '校园内容看板', note: '含内容主题、曝光、收藏率和更新频率的虚构样表。' },
        { name: '活动报名漏斗复盘', note: '演示指标口径、数据异常检查和后续验证建议。' },
      ],
    };

    const contentJob = 'demo-job-content';
    const dataJob = 'demo-job-data';
    const communityJob = 'demo-job-community';
    const communityReview = 'demo-review-community';
    const original = 'demo-resume-original';
    const contentBase = 'demo-resume-content-base';
    const targeted = 'demo-resume-targeted';
    const submitted = 'demo-resume-submitted';
    const story = '校园内容周报\n· 策划并发布 8 篇校园活动内容，按周比较阅读量和收藏率。';
    const funnel = '活动报名漏斗分析\n· 用 SQL 汇总 320 条模拟报名记录，检查浏览、点击和提交环节。';

    const resumes = [
      row(original, -17, -17, {
        name: '林小样 · 简历原版', direction: '通用', kind: 'original', version: 1, confirmed: true,
        content: '林小样｜示例大学 · 信息管理与信息系统\n\n' + story + '\n\n' + funnel + '\n\n技能：内容策划、Excel、SQL、用户访谈',
      }),
      row(contentBase, -15, -15, {
        name: '内容运营 · 方向基础版', direction: '内容运营', kind: 'direction', version: 2, confirmed: true,
        based_on: original, root_id: original, content: story + '\n\n技能：内容策划、Excel、数据看板',
      }),
      row('demo-resume-data-base', -14, -14, {
        name: '数据分析 · 方向基础版', direction: '数据分析', kind: 'direction', version: 3, confirmed: true,
        based_on: original, root_id: original, content: funnel + '\n\n技能：SQL、Excel、数据看板',
      }),
      row(targeted, -7, -7, {
        name: '栖光内容工坊 · 定制版', direction: '内容运营', kind: 'job', version: 4, confirmed: true,
        based_on: contentBase, root_id: original, job_id: contentJob,
        content: story + '\n· 按内容主题记录收藏率和阅读量，整理下一周的选题建议。\n\n技能：内容策划、Excel、数据看板',
      }),
      row(submitted, -6, -6, {
        name: '栖光内容工坊 · 实际投递版', direction: '内容运营', kind: 'sent', version: 5, confirmed: true,
        based_on: targeted, root_id: original, job_id: contentJob,
        content: story + '\n· 按内容主题复盘阅读量与收藏率，并提出下一周的内容测试计划。\n\n技能：内容策划、Excel、数据看板',
        note: '示例中提交给这个岗位的最终版本。',
      }),
    ];

    const jobs = [
      position(contentJob, -10, 0, {
        company: '栖光内容工坊（虚构）', title: '内容运营实习生', direction: '运营类（内容运营）', type: '实习',
        city: '上海', industry: '内容产品', education: '本科在读', deadline: day(7),
        salary: '150–180 元/天（示例）', recruitment_detail: '每周至少 4 天，连续实习 3 个月',
        status: '面试', priority: '高', application_result: '等待反馈', interview_date: day(3) + 'T14:30',
        next_step: '准备二面案例，确认面试时间', resume_id: submitted,
        hard_requirements: ['每周至少 4 天', 'Excel'],
        qualifications: ['能解释内容效果指标及其口径', '具备基础 A/B 测试知识优先'],
        responsibilities: ['策划校园主题内容', '分析收藏率与阅读量，提出内容测试建议'],
        skills: ['内容策划', 'Excel', 'A/B 测试'],
        pending_info: ['内容团队的主要发布平台待确认'],
        jd_text: '用内容策划支持校园主题栏目，每周整理阅读量和收藏率。要求能用 Excel 整理数据，每周至少到岗 4 天。具备基础 A/B 测试知识优先。',
        match: {
          summary: '已有校园选题与效果复盘素材，需补充实验设计的直接依据。',
          advantages: [
            { point: '内容策划', evidence: '个人档案：校园内容周报，策划并发布 8 篇内容。' },
            { point: 'Excel', evidence: '用 Excel 按周对比阅读量和收藏率。' },
          ],
          gaps: [{ point: 'A/B 测试设计', evidence: '档案仅有复盘案例，尚未记录分组与样本量设计。' }],
          hard_conditions: ['每周至少 4 天 · 档案偏好显示可每周到岗 4 天。', 'Excel · 校园内容周报中有使用记录。'],
          pending_info: ['内容团队的主要发布平台待确认'],
          priority_suggestion: '优先准备复盘案例，补充验证选题改进的方法。', confirmed_at: timestamp(-8),
        },
        activity: [activity(-10, '待投递', '未记录'), activity(-6, '已投递', '等待反馈', '已保存实际投递版。'),
          activity(-1, '面试', '等待反馈', '一面结束后，已预约二面。')],
        preparation: [
          task('demo-task-story', '梳理已投递简历中的内容案例', -1, '检查简历里的发布篇数与档案一致。', { completed: true }),
          task('demo-task-ab', '列出内容 A/B 测试的对照方案', 1, '说明如何分组、选择主要指标并处理样本量不足。', {
            priority: '高', knowledge_id: 'demo-knowledge-ab',
          }),
          task('demo-task-rehearse', '复练内容效果的两分钟回答', 2, '优先说清统计窗口、分母和对照条件，再解释观察结果。', {
            priority: '高', interview_id: communityReview,
          }),
          task('demo-task-channel', '确认岗位的主要发布平台', 2, '联系对方确认栏目定位和渠道，再调整准备材料。'),
        ],
      }),
      position('demo-job-product', -4, -1, {
        company: '纸帆校园产品组（虚构）', title: '校园产品助理', direction: '产品类（用户研究）', type: '实习',
        city: '杭州', industry: '校园服务', education: '本科及以上', deadline: day(5), priority: '高',
        next_step: '整理图书漂流访谈纪要后投递', hard_requirements: ['每周至少 3 天', '用户访谈'],
        responsibilities: ['跟进需求反馈', '整理用户访谈与原型迭代记录'],
        pending_info: ['薪资和实际到岗日期待确认'], jd_text: '维护校园服务需求池，完成访谈纪要和产品原型。每周至少实习 3 天。',
      }),
      position(dataJob, -9, -2, {
        company: '雾河数据实验室（虚构）', title: '用户数据分析实习生', direction: '数据分析', type: '实习',
        city: '上海', industry: '数据服务', education: '本科在读', deadline: day(4), status: '笔试',
        application_result: '等待反馈', next_step: '做一轮 SQL 窗口函数练习', resume_id: 'demo-resume-data-base',
        hard_requirements: ['SQL + Excel'], skills: ['SQL', 'Excel', '数据看板'],
        responsibilities: ['定义用户漏斗指标，检查埋点与样本缺失'], pending_info: ['笔试时长待确认'],
        jd_text: '使用 SQL 和 Excel 整理产品漏斗，说明指标分母、样本缺失与归因边界。',
        activity: [activity(-9, '已投递', '等待反馈'), activity(-2, '笔试', '等待反馈', '收到笔试通知。')],
        preparation: [
          task('demo-task-sql', '练习窗口函数与漏斗去重', 2, '做题后记录去重层级和窗口分区字段。', {
            priority: '高', knowledge_id: 'demo-knowledge-sql',
          }),
          task('demo-task-metrics', '检查指标口径说明', 2, '写清统计周期、分母和缺失值处理。'),
        ],
      }),
      position(communityJob, -26, -9, {
        company: '远灯社区小组（虚构）', title: '社区内容实习生', direction: '运营类（社区运营）', type: '实习',
        city: '杭州', industry: '社区服务', status: '已结束', application_result: '未通过',
        outcome_note: '收到未通过通知，反馈中未说明具体原因。', deadline: day(-12),
        hard_requirements: ['内容策划'], responsibilities: ['策划社区栏目，追踪内容传播效果'],
        jd_text: '策划社区内容栏目，并记录阅读和收藏变化。',
        activity: [activity(-26, '已投递', '等待反馈'), activity(-14, '面试', '等待反馈'),
          activity(-9, '已结束', '未通过', '反馈中未说明具体原因。')],
      }),
      position('demo-job-archive', -18, -8, {
        company: '麦屿品牌工作室（虚构）', title: '品牌活动助理', direction: '市场营销类（品牌活动）', type: '实习',
        city: '成都', industry: '品牌服务', status: '已归档', application_result: '不申请', priority: '低',
        outcome_note: '线下到岗地点与本学期安排冲突。', deadline: day(-6),
        jd_text: '支持线下活动执行与物料核对，需要在成都现场到岗。',
        activity: [activity(-18, '待投递', '未记录'), activity(-8, '已归档', '不申请', '到岗地点与学期安排冲突。')],
      }),
      position('demo-job-offer', -23, -4, {
        company: '青瓦数据社（虚构）', title: '运营数据实习生', direction: '数据分析', type: '实习',
        city: '杭州', industry: '运营服务', status: '已结束', application_result: '收到录用',
        outcome_note: '已收到示例录用通知，计划确认入职日期后再决定。', deadline: day(-10),
        jd_text: '维护运营日报和活动报表，协助整理数据质量问题。',
        activity: [activity(-23, '已投递', '等待反馈'), activity(-15, '面试', '等待反馈'),
          activity(-4, '已结束', '收到录用', '待核实入职日期。')],
      }),
    ];

    const question = '如何判断一条内容是否有效？';
    const answer = '先明确目标。如果目标是收藏，我会在相同统计窗口内比较收藏率，同时记录曝光量和内容主题。';
    const interviews = [
      row(communityReview, -14, -10, {
        job_id: communityJob, company: '远灯社区小组（虚构）', title: '社区内容实习生', round: '一面',
        date: day(-14), mode: '文字复盘', status: '已复盘', result: '未通过', knowledge_saved: true,
        raw_memory: '问：' + question + '\n答：' + answer + '\n反馈：指标和目标对上了。\n问：如何区分主题和发布时间的影响？\n答：我提到固定发布时间，但没有说分组。\n卡点：未解释如何控制样本差异。',
        analysis: {
          summary: '两道题分别检验指标选择与实验控制。',
          questions: [
            { q: question, my_answer: answer, confidence: '高', idea: '先从目标反推指标，再明确分母与统计窗口。', feedback: '指标和目标对上了。' },
            { q: '如何区分主题和发布时间的影响？', my_answer: '固定发布时间。', confidence: '中',
              idea: '预先定义分组并固定一个变量。', stuck: '没有解释分组与样本差异。' },
          ],
          missing: ['待补充例子里的曝光门槛。'],
        },
        evaluation: {
          performance: '能把内容目标对应到指标，混杂因素和分组设计仍需练习。',
          strengths: ['说明了收藏率与内容目标的关系。'],
          improvements: ['补充分组、样本量和发布时间控制。'],
          advice: ['练习用同一个校园内容案例解释验证过程。'],
          action_items: ['画出两组对照方案，写明主要指标和停止条件。'],
          good_answers: [{ q: question, answer }],
          disclaimer: '评估依据为虚构面试回忆，招聘方未说明未通过的具体原因。',
        },
      }),
      row('demo-review-content', -1, -1, {
        job_id: contentJob, company: '栖光内容工坊（虚构）', title: '内容运营实习生', round: '一面',
        date: day(-1), mode: '文字复盘', status: '待分析', result: '进入下一轮',
        raw_memory: '问：校园周报里为什么用收藏率？\n答：有些主题适合留作以后查看，所以要观察收藏率，还需要结合曝光量。\n卡点：没说清楚收藏率的分母。\n反馈：请在二面补充数据看板的例子。',
      }),
      row('demo-review-data', -3, -2, {
        job_id: dataJob, company: '雾河数据实验室（虚构）', title: '用户数据分析实习生', round: 'HR 面',
        date: day(-3), mode: '文字复盘', status: '待补充结果', result: '等待中',
        raw_memory: '问：如何处理一个人重复提交报名表？\n答：先定义唯一用户 ID 和统计窗口，再选第一条有效报名记录。',
        analysis: {
          summary: '主要考查漏斗的去重口径。',
          questions: [{ q: '如何处理一个人重复提交报名表？', my_answer: '按用户 ID 和统计窗口保留第一条有效记录。', confidence: '高' }],
          missing: ['待核实取消后重新报名是否算同一个转化。'],
        },
      }),
    ];

    const entry = (id, type, title, direction, content, extra = {}) => row(id, -12, -10, {
      type, title, direction, content, source: 'manual', ...extra,
    });
    const knowledge = [
      entry('demo-knowledge-review', '复盘结论', '远灯社区 · 一面复盘结论', '运营类（社区运营）',
        '下次练习先描述问题、目标和数据口径，再说明如何控制变量。收到的未通过通知没有说明具体原因。', {
          source: 'review', interview_id: communityReview, review_key: 'summary',
        }),
      entry('demo-knowledge-answer', '优质回答', question, '内容运营', answer, {
        source: 'review', interview_id: communityReview, review_key: 'answer:' + question,
      }),
      entry('demo-knowledge-ab', '案例', '内容 A/B 测试的控制变量', '内容运营',
        '先选一个可操作的变量，比如标题。尽量在同一渠道、时段与人群比较，预先约定主要指标与观察窗口。'),
      entry('demo-knowledge-sql', '练习题', 'SQL 窗口函数：每位用户首条有效报名', '数据分析',
        '按 user_id 分区、按 event_at 排序。筛选首条有效记录，解释如何处理同一时刻的重复提交。'),
      entry('demo-knowledge-funnel', '知识笔记', '漏斗转化的分母和时间窗口', '数据分析',
        '每一步都写清楚统计对象、分母、时间窗口。跨天转化要提前约定归属方式。'),
      entry('demo-knowledge-interview', '面经', '用户访谈例题：怎样判断一个需求值得做', '产品实习',
        '说明目标人群、现有替代方案、出现频率和可验证的下一步。保留用户原话和自己的判断依据。'),
    ];

    return { ...Store.empty(), profile, jobs, resumes, interviews, knowledge };
  }

  return { create };
})();
