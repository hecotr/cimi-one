// The prototype clock records observable work. Runtime credentials and external tools are not used.
const finished=new Set(['已记录','已完成','已通过']);
export const stepInterval=12000;

function shiftTime(at,minutes) {
  const parsed=Date.parse((at || '2026-12-01 09:30').replace(' ','T')+'Z');
  return new Date((Number.isFinite(parsed)?parsed:Date.UTC(2026,11,1,9,30))+minutes*60000).toISOString().slice(0,16).replace('T',' ');
}

export function actionEvidence(task,stage,phase,source) {
  const {title,person,note}=stage;
  const target=source?.label || '本任务的委托和补充资料';
  if (phase==='start') return {label:'开始'+title,detail:note || ('由'+person+'接手，使用'+target+'。'),ref:source};
  if (task.id==='callbacks' && /字段清单/.test(title)) return {label:'已整理三个回调字段',detail:'从字段说明中取出任务编号、执行编号和回调状态，作为样例对照列。',ref:source};
  if (task.id==='callbacks' && /样例/.test(title)) return {label:'完成正常与重试回调对照',detail:'任务 T-27 对应首次执行 R-01 和重试执行 R-02，两条记录分别保留执行结果。',ref:source};
  if (/资料|来源|字段|核对|检索/.test(title)) return {label:title+'已完成',detail:'已经核对'+target+'。'+(note || '核对结果已记入本次任务。'),ref:source};
  return {label:title+'已完成',detail:note || ('已整理「'+task.title+'」本步骤的输出。'),ref:source};
}

export function recordAction(run,at,person,step,kind,label,detail='',ref=null) {
  const event={at,person,step,kind,label,detail,cycle:run.cycle,...(ref?{ref}:{})};
  run.events.push(event);
  return event;
}

export function initialRun(task,rows,source,at,fresh=false) {
  const plan=rows.filter(row=>row[1]!=='我').map(([title,person,,note])=>({title,person,note}));
  const run={cycle:1,plan,cursor:0,events:[],inputs:[],nextAt:0};
  if (!plan.length) return run;
  const workers=rows.filter(row=>row[1]!=='我');
  const complete=['done','review'].includes(task.state);
  if (!fresh) {
    if (complete) run.cursor=plan.length*2;
    else {
      const done=workers.findIndex(row=>!finished.has(row[2]));
      const index=done<0?plan.length:done;
      run.cursor=index*2+(task.state==='running' && index<plan.length?1:0);
    }
  }
  const start=fresh?at:shiftTime(at,-run.cursor-2);
  recordAction(run,start,plan[0].person,0,'assigned','接到任务',task.goal);
  for (let i=0;i<run.cursor;i++) {
    const step=Math.floor(i/2),stage=plan[step],phase=i%2?'result':'start';
    const fact=actionEvidence(task,stage,phase,source);
    recordAction(run,shiftTime(start,i+1),stage.person,step,phase,fact.label,fact.detail,fact.ref);
  }
  if (!fresh && task.id==='callbacks' && task.state==='running') {
    recordAction(run,shiftTime(at,-1),task.worker,1,'read','已读取回调字段表 V1','已定位「标识与状态」。正在对照重试样例的任务编号与执行编号。',source);
  }
  if (!fresh && complete) {
    const stage=plan.at(-1);
    recordAction(run,at,stage.person,plan.length-1,'delivery','已提交交付',task.asset?'交付内容已附在本任务。':'结果和核对说明已提交。',task.asset && task.ver?{id:task.asset,ver:task.ver}:null);
    if (task.state==='done') recordAction(run,at,stage.person,plan.length-1,'accepted','发起人已验收','本轮执行结束，可以继续询问当时的依据。');
  }
  return run;
}

export function stageRows(run,state) {
  const rows=run.plan.map(({title,person,note},i)=>{
    let status='等待上一步';
    if (run.cursor>=(i+1)*2) status='已完成';
    else if (i===Math.floor(run.cursor/2)) status=state==='running'?'进行中':state==='paused'?'已暂停':state==='failed'?'失败':state==='cancelled'?'已停止':'等待处理';
    return [title,person,status,note];
  });
  return rows.concat([['人工验收','我',state==='done'?'已通过':state==='review'?'等我验收':'等待交付','对照目标、交付和依据确认结果。']]);
}
