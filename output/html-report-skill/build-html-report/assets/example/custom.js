(() => {
 const scope=document.getElementById('explore');
 if(!scope)return;
 const routes={
  independent:{title:'任务记录保持独立',benefit:'任务、上下文和交付记录由协调层保存，便于替换执行器。',cost:'需要实现最小任务状态和执行适配层。',status:'文档建议路径'},
  extension:{title:'可能减少首版自建工作',benefit:'如果 OpenCode 的扩展机制适用，可复用其中的部分能力。',cost:'主控依赖执行器生命周期与扩展接口，可行性待核实。',status:'待验证的备选路径'},
  wrapper:{title:'初步启动与调用较简单',benefit:'通过统一界面包装执行器命令，可以集中部分启动操作。',cost:'难以单独支撑长期任务恢复、统一验收和跨资源工作。',status:'能力边界较窄的路径'}
 };
 scope.querySelectorAll('[data-route]').forEach(button=>button.addEventListener('click',()=>{
  const row=routes[button.dataset.route];
  scope.querySelectorAll('[data-route]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  for(const key of ['title','benefit','cost','status'])scope.querySelector('#route-'+key).textContent=row[key];
 }));
})();