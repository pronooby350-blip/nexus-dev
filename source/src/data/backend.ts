// Where accounts, chat and the shared AI live. These values are public by design: setup/firestore.rules decides who may do what.
// Until `firebase` is filled in, the site works without accounts. `ai` is the address of the worker in setup/ai-worker.js.
export const BACKEND: { firebase: null | { apiKey: string; authDomain: string; projectId: string; appId: string }; ai: string } = {
  firebase: { apiKey: 'AIzaSyAqNcvKyFeKFoznxyDgNklHvXCo2H24tYA', authDomain: 'nexus-dev-be092.firebaseapp.com', projectId: 'nexus-dev-be092', appId: '1:131836166221:web:90ff6d1eaa95b3e38c5c04' },
  ai: 'https://nexu-ai.pronooby350.workers.dev',
};
