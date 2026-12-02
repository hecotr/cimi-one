import {test} from 'node:test';
import assert from 'node:assert/strict';
import {indexWorkerTasks, groupWorkerTasks} from '../src/workspace/worker-board.js';

test('a shared task belongs to both Workers, while only the current executor is busy', () => {
  const people=[{id:'r',name:'研究员',enabled:true},{id:'w',name:'撰写员',enabled:true},{id:'k',name:'知识助手',enabled:true}];
  const tasks=[
    {id:'run',state:'running',crew:[{id:'r',name:'旧显示名'},{id:'w',name:'撰写员'},{id:'w',name:'撰写员'}]},
    {id:'done',state:'done',crew:[{name:'撰写员'}]},
    {id:'free',state:'pending',crew:[]}
  ];
  const index=indexWorkerTasks(people,tasks,t=>t.crew,(_,m)=>m.id==='r');
  assert.equal(index.byId.get('r').active,1);
  assert.equal(index.byId.get('r').name,'研究员');
  assert.equal(index.byId.get('w').active,0);
  assert.equal(index.byId.get('k').tasks.length,0);
  assert.deepEqual(index.byId.get('w').tasks.map(t=>t.id),['run','done']);
  assert.equal(index.members.get('run').get('r'),'旧显示名');
  assert.deepEqual(groupWorkerTasks(tasks,index).map(g=>[g.id,g.tasks.map(t=>t.id)]),[['r',['run']],['w',['run','done']],['unassigned',['free']]]);
});

test('completed work remains browsable for a removed Worker, distinct from an installed idle Worker', () => {
  const history={id:'past',state:'done',crew:[{id:'old',name:'原执行者'}]};
  const index=indexWorkerTasks([{id:'new',name:'新执行者',enabled:true}],[history],t=>t.crew,()=>false);
  assert.equal(index.byId.get('old').availability,'history');
  assert.equal(index.byId.get('new').availability,'idle');
  assert.deepEqual(groupWorkerTasks([history],index,'old')[0].tasks,[history]);
  assert.deepEqual(groupWorkerTasks([history],index,'new'),[]);
});
