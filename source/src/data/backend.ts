// Where accounts, chat and the shared AI live. These values are public by design: setup/firestore.rules decides who may do what.
// Until `firebase` is filled in, the site works without accounts. `ai` is the address of the worker in setup/ai-worker.js.
export const BACKEND: { firebase: null | { apiKey: string; authDomain: string; projectId: string; appId: string }; ai: string } = {
  firebase: null,
  ai: '',
};
