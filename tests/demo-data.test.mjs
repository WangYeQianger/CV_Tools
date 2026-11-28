import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInContext, createContext } from 'node:vm';

const scripts = ['store.js', 'demo-data.js'].map(file =>
  readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8'));
const reference = new Date(2026, 10, 28, 12);

function browserStore() {
  const storage = new Map();
  const context = createContext({
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  });
  scripts.forEach(script => runInContext(script, context));
  const { Store, DemoData } = runInContext('({ Store, DemoData })', context);
  return { Store, DemoData, storage };
}

test('the demo workspace can be saved and all links resolve in the restored data', () => {
  const { Store, DemoData } = browserStore();
  Store.write(DemoData.create(reference), Store.DEMO_KEY);
  const data = Store.read(Store.DEMO_KEY);
  const { jobs, resumes, interviews, knowledge } = data;

  assert.equal(data.profile.basic.name, '林小样');
  assert.equal(jobs.length, 6);
  assert.equal(resumes.length, 5);
  assert.equal(interviews.length, 3);
  assert.equal(knowledge.length, 6);

  for (const job of jobs) {
    if (job.resume_id) assert.ok(resumes.some(resume => resume.id === job.resume_id));
    for (const task of job.preparation || []) {
      if (task.knowledge_id) assert.ok(knowledge.some(item => item.id === task.knowledge_id));
      if (task.interview_id) assert.ok(interviews.some(review => review.id === task.interview_id));
    }
  }

  for (const resume of resumes) {
    if (resume.job_id) assert.ok(jobs.some(job => job.id === resume.job_id));
    if (resume.based_on) {
      const base = resumes.find(candidate => candidate.id === resume.based_on);
      assert.ok(base && base.version < resume.version);
    }
    if (resume.root_id) assert.ok(resumes.some(root => root.id === resume.root_id && root.kind === 'original'));
  }
  for (const review of interviews) assert.ok(jobs.some(job => job.id === review.job_id));
  for (const entry of knowledge) {
    if (entry.interview_id) assert.ok(interviews.some(review => review.id === entry.interview_id && review.knowledge_saved));
  }

  const position = jobs.find(job => job.status === '面试');
  const submitted = resumes.find(resume => resume.id === position.resume_id);
  assert.equal(submitted.kind, 'sent');
  assert.equal(submitted.job_id, position.id);
  assert.equal(position.interview_date, '2026-12-01T14:30');
  assert.equal(position.deadline, '2026-12-05');
  assert.ok(position.preparation.some(task => task.completed));
  assert.ok(position.preparation.some(task => !task.completed));
});

test('first entry seeds only the demo key and a later entry preserves edits', () => {
  const { Store, DemoData, storage } = browserStore();
  const personal = Store.empty();
  personal.profile.basic.name = '个人记录';
  Store.write(personal);
  const before = storage.get(Store.KEY);
  let seedCount = 0;
  const openDemo = () => Store.read(Store.DEMO_KEY, () => {
    seedCount++;
    return Store.write(DemoData.create(reference), Store.DEMO_KEY);
  });

  const demo = openDemo();
  demo.profile.basic.name = '已编辑的演示档案';
  demo.jobs[0].preparation[0].completed = false;
  Store.write(demo, Store.DEMO_KEY);
  assert.equal(openDemo().profile.basic.name, '已编辑的演示档案');
  assert.equal(openDemo().jobs[0].preparation[0].completed, false);
  assert.equal(seedCount, 1);
  assert.equal(storage.get(Store.KEY), before);
  assert.equal(Store.read().profile.basic.name, '个人记录');
});
