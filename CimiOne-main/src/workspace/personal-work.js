// Recognize explicit statements separately from questions and commissions.
export function personalIntent(input) {
  const q=input.trim();
  const asking=/[?？]|[吗呢][。！!\s]*$|是否|能否|要不要|能不能|可不可以|是不是|有哪些|有几|有什么/.test(q);
  const reviewOnly=/待.*验收|需要.*验收|等.*验收/.test(q) && !/其他|其它|还有什么要处理/.test(q);
  if (!reviewOnly && /需要我处理|等我处理|待我处理|我的待办|有什么待办|哪些待办|有什么需要处理|哪些.{0,5}(?:要|待)处理/.test(q)
      && !/设为|记为|写入|帮我(?:写|整理|起草)/.test(q)) return {kind:'attention'};
  if (/当前重点|本周重点|工作重点|现在的重点/.test(q) && (asking || /看看|查看|是什么/.test(q)) && !/设为|列为/.test(q)) return {kind:'showFocus'};
  if (asking || /(?:别|不要|暂不|不用|先不|没有|不是)(?:再|把.{0,20})?(?:记|定|列|设|决定)|尚未决定|还没决定|假如|假设|如果/.test(q)) return null;
  const focus=q.match(/(?:把|将|请把|请将)?([^。！？]+?)(?:设为|设成|列为|作为|记为|定为|是)(?:我(?:的)?|我们(?:的)?)?(?:这周|本周|今天|当前|接下来|近期|本月|下周|这周的|本周的|今天的|下周的)?(?:的)?(?:工作)?重点/) ||
    q.match(/(?:我的|本周|当前|今天的|本周的)(?:工作)?重点(?:是|为|[：:])\s*([^。！？]+)/);
  if (focus) {
    const title=focus[1].replace(/^(?:请|帮我|麻烦)?(?:把|将)?/,'').replace(/[，,。]+$/,'').trim();
    if (title) return {kind:'focus',title};
  }
  const own=q.match(/^(.{1,45}?)(?:由)?我(?:来|自己(?:来)?|负责)(.{1,35})[。！!]?$/) ||
    q.match(/^我(?:自己(?:来)?|来|负责)(.{2,50})[。！!]?$/);
  if (own) return {kind:'own',title:q.replace(/[。！!]+$/,'')};
  if (/^(?:请|帮我)?(?:记为|记录为|写入|列入)(?:本|该|这个)?项目(?:决策|决定)[。！!]*$/.test(q)) return null;
  const mark=/(?:记[录为]|记作|写入|列入|记录[为到]|记录成|记录下来.{0,3})(?:到|为|一[个项条]?)?(?:本|这个|该)?(?:项目|这项)?(?:决策|决定)/;
  if (!/^(?:我们|我|现在|已经|最终|正式|已)*(?:决定|确定采用|决定采用)|就定为/.test(q) && !mark.test(q)) return null;
  const title=q.replace(/^[，,。\s]*(?:(?:我们|我|现在|已经|最终|正式|已)*(?:决定|确定采用))[：:\s]*/,'')
    .replace(/[，,。]\s*(?:请|帮我)?(?:把(?:它|这条|这件事))?(?:记为|记作|记录为|写入|列入)(?:本|这个|该)?项目(?:决策|决定).*$/,'')
    .replace(/^(?:请|帮我)?(?:把|将)/,'').replace(/(?:记为|记录为|写入|列入)(?:项目)?(?:决策|决定)[。！!]*$/,'').replace(/[。！!，,\s]+$/,'').trim();
  return title?{kind:'decision',title}:null;
}

// Split only when the user gives multiple recognizable instructions. Keep their full message as the source.
export function personalActions(input) {
  const segments=input.split(/[，,。；;]/u).map(q=>q.trim()).filter(Boolean);
  const parts=[];
  for (const q of segments) {
    let intent=personalIntent(q);
    if (!intent && !/[?？]|不要|暂不|如果/.test(q)) {
      if (/^(?:请|麻烦)?(?:帮我|替我)?(?:留意|关注|持续关注|盯住|盯着|跟踪)|^(?:每周|每星期|每天|工作日).*(?:生成|整理|输出)/.test(q)) intent={kind:'proactive'};
      else if (/^(?:请|帮我|替我|麻烦)(?:为.{0,20}?)?(?:整理|核对|编写|起草|生成|制作|分析|撰写)/.test(q)) intent={kind:'commission'};
    }
    if (intent) parts.push({q,intent});
    else if (parts.length) parts.at(-1).q+='，'+q;
  }
  if (parts.length>1 && parts.some(p=>!['proactive','commission'].includes(p.intent.kind))) return parts;
  const single=personalIntent(input);
  return single?[{q:input,intent:single}]:[];
}

export function workerAssignment(t,person,rows,summary) {
  const owned=rows.filter(row=>row[1]===person),complete=row=>['已记录','已完成','已通过'].includes(row[2]);
  if (['review','done'].includes(t.state)) return {label:'分工已完成',tone:'live',detail:t.state==='done'?'任务已验收，可以继续询问交付细节。':'已提交本轮结果，等待任务验收。'};
  if (t.state==='cancelled') return {label:'已停止',tone:'',detail:'任务已取消，执行记录可继续查阅。'};
  if (owned.length && owned.every(complete)) return {label:'分工已完成',tone:'live',detail:'已完成「'+owned.at(-1)[0]+'」，进展已记入任务。'};
  if (t.state!=='running') return {label:({pending:'待开始',paused:'已暂停',failed:'执行受阻',environment:'等待设备',resource:'等待资源',dispatch:'待分派'})[t.state] || '等待处理',tone:'wait',detail:summary};
  const current=rows.find(r=>r[2]==='进行中'),next=owned.find(r=>!complete(r));
  if (current?.[1]===person) return {label:'执行中',tone:'info',detail:'正在'+current[0],active:true};
  return {label:'等待接手',tone:'wait',detail:current && next?'等待'+current[1]+'完成「'+current[0]+'」，随后'+next[0]+'。':next?'等待开始「'+next[0]+'」。':'等待分派工作。'};
}
