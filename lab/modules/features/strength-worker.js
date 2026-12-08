import { createStrengthModel } from './strength-engine.js';

let model;
self.addEventListener('message', ({ data }) => {
  if (data.catalog) {
    model = createStrengthModel(data.catalog);
    return;
  }
  try {
    const rows = model.rank(data.options);
    self.postMessage({ id: data.id, rows });
  } catch {
    self.postMessage({ id: data.id, failed: true });
  }
});
