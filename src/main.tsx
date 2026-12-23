import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { connectAi } from './lib/ai';
import { connectStore } from './lib/store';
createRoot(document.getElementById('root')!).render(<App />);
connectStore(); connectAi();
(window as any).claude?.hot?.snapshot?.(() => ({ draft: (document.getElementById('ask') as HTMLTextAreaElement | null)?.value || '' }));
