import test from 'node:test';
import assert from 'node:assert/strict';
import { personalActions, personalIntent, workerAssignment } from '../src/workspace/personal-work.js';

test('one chat turn can contain a focus, personally owned work, a decision and a watch', () => {
  const parts=personalActions('周五评审是本周重点，讲稿我自己写。产品名就定为 Cimi One，帮我留意关联方案的接口变化。');
  assert.deepEqual(parts.map(p=>p.intent.kind), ['focus','own','decision','proactive']);
  assert.equal(parts[2].intent.title,'产品名就定为 Cimi One');
});

test('a request to record a decision qualifies the preceding statement only once', () => {
  const parts=personalActions('决定 Cimi Harness 的回调超时设为 30 秒，请记为项目决策。');
  assert.deepEqual(parts.map(p=>p.intent.kind), ['decision']);
  assert.match(parts[0].intent.title,/回调超时设为 30 秒$/);
  for (const q of ['还没决定采用哪个名字。','如果产品名就定为甲呢？','不要把周报设为本周重点。','产品名就定为甲可以吗？']) {
    assert.equal(personalActions(q).length,0,q);
  }
  assert.equal(personalIntent('哪些任务待我验收？'),null);
  assert.equal(personalIntent('今天有哪些事情需要我处理？').kind,'attention');
  assert.ok(!personalActions('周五评审是本周重点吗').some(part=>part.intent.kind==='focus'));
  assert.equal(personalActions('产品名就定为甲可以吗').length,0);
});

test('each Worker reports its own progress through a handoff', () => {
  const rows=[['核对接口','研究员','进行中'],['撰写说明','撰写员','待开始']];
  assert.equal(workerAssignment({state:'running'},'研究员',rows,'').label,'执行中');
  assert.match(workerAssignment({state:'running'},'撰写员',rows,'').detail,/等待研究员完成「核对接口」/);
  rows[0][2]='已记录';
  assert.equal(workerAssignment({state:'paused'},'研究员',rows,'').label,'分工已完成');
  assert.equal(workerAssignment({state:'resource'},'撰写员',rows,'等待授权').detail,'等待授权');
});
