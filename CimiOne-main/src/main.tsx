import { startDesignReview } from './design/review.js';

startDesignReview();
const host = document.getElementById('root')!;
if (new URLSearchParams(window.location.search).get('scenario') === 'week') {
  Promise.all([import('react'), import('react-dom/client'), import('./App')]).then(([React, dom, { default: App }]) => {
    dom.createRoot(host).render(React.createElement(React.StrictMode, null, React.createElement(App)));
  });
} else {
  import('./workspace/application.js').then(({ mountWorkspace }) => mountWorkspace(host));
}
