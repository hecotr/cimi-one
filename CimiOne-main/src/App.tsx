import { useLayoutEffect, useRef } from 'react';
import './index.css';
import './design/week.css';
import { StoreProvider, useStore } from './store';
import { Sidebar, Palette, Toast } from './views/Shell';
import { Home } from './views/Home';
import { TaskView } from './views/TaskView';
import { ArtifactView } from './views/ArtifactView';
import { AgentsPage, MemoryPage, ProactivePage, ProjectView, ResourcesPage, WorkPage } from './views/Pages';
import { SheetLayer } from './views/Sheets';
import { WorkPanel } from './views/WorkPanel';
import { WorkerView } from './views/Workers';
import { cn } from './ui';

function Main() {
  const { state: s } = useStore();
  const r = s.route;
  const withPanel = r.view === 'home' || r.view === 'task' || r.view === 'worker';
  const main = useRef<HTMLElement>(null);
  const objectId = 'id' in r ? r.id : undefined;
  const worker = r.view === 'worker' ? r.worker : undefined;
  useLayoutEffect(() => {
    if (main.current) main.current.scrollTop = 0;
  }, [r.view, objectId, worker]);
  return (
    <main ref={main} className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto rounded-[14px] bg-panel shadow-ring min-[980px]:flex-row min-[980px]:overflow-hidden">
      <div className={cn('flex min-h-0 min-w-0 flex-col', withPanel ? 'h-[min(680px,86dvh)] shrink-0 min-[980px]:h-auto min-[980px]:flex-1' : 'flex-1')}>
        <Home active={r.view === 'home'} />
        {r.view === 'task' && <TaskView key={r.id} id={r.id} />}
        {r.view === 'worker' && <WorkerView key={JSON.stringify([r.id, r.worker])} taskId={r.id} worker={r.worker} />}
        {r.view === 'artifact' && (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
            <ArtifactView key={r.id} id={r.id} version={r.version} compare={r.compare} />
          </div>
        )}
        {r.view === 'project' && <ProjectView id={r.id} />}
        {r.view === 'work' && <WorkPage />}
        {r.view === 'memory' && <MemoryPage />}
        {r.view === 'agents' && <AgentsPage />}
        {r.view === 'resources' && <ResourcesPage />}
        {r.view === 'proactive' && <ProactivePage />}
      </div>
      <WorkPanel visible={withPanel} />
      <SheetLayer />
    </main>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <div className="week-workspace flex h-dvh min-w-0 flex-col overflow-hidden bg-canvas p-2 min-[980px]:flex-row min-[980px]:pl-0">
        <Sidebar />
        <Main />
      </div>
      <Toast />
      <Palette />
    </StoreProvider>
  );
}
