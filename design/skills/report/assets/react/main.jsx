import '@nkzw/design/apollo.css';
import { createRoot, hydrateRoot } from 'react-dom/client';
import Report, { title } from './Report.tsx';
const root = document.getElementById('report');
document.title = title;
if (root.hasChildNodes()) {
  hydrateRoot(root, <Report />);
} else {
  createRoot(root).render(<Report />);
}
