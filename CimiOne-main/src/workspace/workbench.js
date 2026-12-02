const workKinds=new Set(['start','read','result','context','delivery']);

export function recentWorkerActivity(tasks,runFor,members,since) {
  const workers=new Map();
  for (const task of tasks) {
    const crew=members(task);
    if (!crew.length) continue;
    const latest=new Map();
    for (const event of runFor(task).events) {
      const previous=latest.get(event.person);
      if (event.at>=since && workKinds.has(event.kind) && (!previous || previous.at<=event.at)) latest.set(event.person,event);
    }
    for (const member of crew) {
      const event=latest.get(member.name);
      if (!event) continue;
      const key=member.id || member.name;
      if (!workers.has(key)) workers.set(key,{key,name:member.name,jobs:[]});
      workers.get(key).jobs.push({task,event});
    }
  }
  const result=[...workers.values()];
  for (const worker of result) worker.jobs.sort((a,b)=>b.event.at.localeCompare(a.event.at));
  return result.sort((a,b)=>b.jobs[0].event.at.localeCompare(a.jobs[0].event.at));
}

// Each pane owns its scroll. Keep unchanged forms mounted when another part of the pane updates.
const panes=new WeakMap();
export function updateWorkbenchPane(pane,html,key) {
  const previous=panes.get(pane);
  if (previous?.key===key && previous.html===html) return;
  const same=previous?.key===key;
  const template=document.createElement('template');
  template.innerHTML=html;
  const feed=pane.querySelector('.execution-feed,.desk-main-history');
  const y=pane.scrollTop,feedY=feed?.scrollTop || 0,atEnd=!feed || feed.scrollHeight-feed.clientHeight-feedY<40;
  const opened=same?[...pane.querySelectorAll('details[open]')].map(el=>el.dataset.eventKey || el.dataset.fold).filter(Boolean):[];
  const forms=new Map();
  for (const next of template.content.querySelectorAll('form[data-form]')) {
    const id=next.dataset.form,markup=next.outerHTML;
    const old=same && previous.forms.get(id);
    if (old && old.markup===markup) {
      next.replaceWith(old.node);
      forms.set(id,old);
    } else forms.set(id,{node:next,markup});
  }
  pane.replaceChildren(template.content);
  panes.set(pane,{html,key,forms});
  for (const el of pane.querySelectorAll('details[data-event-key],details[data-fold]')) {
    if (opened.includes(el.dataset.eventKey || el.dataset.fold)) el.open=true;
  }
  const updated=pane.querySelector('.execution-feed,.desk-main-history');
  if (updated) updated.scrollTop=same && !atEnd?feedY:updated.scrollHeight;
  pane.scrollTop=same?y:0;
}
