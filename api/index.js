import { createApp } from '../server/index.js';

const { app, store } = createApp();
const initPromise = store.init().catch((err) => {
  console.error('Vercel cold-start store.init error:', err.message);
});

export default async function handler(req, res) {
  await initPromise;
  return app(req, res);
}
