// A task may have several participants. Keep task membership distinct from the current executing step.
export function indexWorkerTasks(people,tasks,crewFor,isExecuting) {
  const byId=new Map(),byName=new Map(),members=new Map();
  function add(id,name,person) {
    const row={id,name,person,tasks:[],active:0,availability:person?'idle':'history'};
    byId.set(id,row);
    if (!byName.has(name)) byName.set(name,row);
    return row;
  }
  for (const person of people) add(person.id,person.name,person);
  for (const task of tasks) {
    const assigned=new Map();
    for (const member of crewFor(task)) {
      if (!member.name || member.name==='我') continue;
      const row=(member.id?byId.get(member.id):byName.get(member.name)) ||
        add(member.id || 'history:'+member.name,member.name,null);
      if (assigned.has(row.id)) continue;
      assigned.set(row.id,member.name);
      row.tasks.push(task);
      if (task.state==='running' && isExecuting(task,member)) row.active++;
    }
    members.set(task.id,assigned);
  }
  for (const row of byId.values()) {
    if (row.active) row.availability='busy';
    else if (row.person) row.availability=row.person.enabled===false?'disabled':'idle';
  }
  return {rows:[...byId.values()],byId,members};
}

export function groupWorkerTasks(tasks,index,selected='all') {
  const groups=new Map();
  function put(id,name,task) {
    if (selected!=='all' && id!==selected) return;
    if (!groups.has(id)) groups.set(id,{id,name,tasks:[]});
    groups.get(id).tasks.push(task);
  }
  for (const task of tasks) {
    const assigned=index.members.get(task.id);
    if (assigned?.size) {
      for (const id of assigned.keys()) put(id,index.byId.get(id).name,task);
    } else put('unassigned','待分派',task);
  }
  return [...groups.values()];
}
