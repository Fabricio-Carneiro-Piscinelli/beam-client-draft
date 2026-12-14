// Preview entry point. Managed by the Studio: do not edit.
import '@beam/ds/fonts.css';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { PreviewShell } from './shell';
import { screens } from './screens';

const root = document.getElementById('root');
if (root) createRoot(root).render(<PreviewShell screens={screens} />);
