import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { aiAccount, connectAi } from './lib/ai';
import { onMe, startCloud } from './lib/cloud';
import { connectStore } from './lib/store';
createRoot(document.getElementById('root')!).render(<App />);
connectStore(); connectAi(); onMe(aiAccount); startCloud();
(window as any).claude?.hot?.snapshot?.(() => ({ draft: (document.getElementById('ask') as HTMLTextAreaElement | null)?.value || '' }));
