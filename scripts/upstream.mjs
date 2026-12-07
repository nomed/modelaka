// Canonical model identities are lab/model keys, not provider offering IDs.
export const UPSTREAM_CATALOG_URL = 'https://models.dev/catalog.json';
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const safeId = x => typeof x === 'string' && x.length > 0 && x.length <= 512 && !/[\u0000-\u001f\u007f]/.test(x);

export function canonicalIndex(catalog) {
  if (!record(catalog) || !record(catalog.models) || !record(catalog.providers)) throw new Error('invalid models.dev combined catalog');
  const models = new Map();
  for (const [id, model] of Object.entries(catalog.models)) {
    if (!safeId(id) || !id.includes('/') || !record(model) || model.id !== id) throw new Error('invalid models.dev canonical model');
    models.set(id, model);
  }
  if (!models.size) throw new Error('models.dev returned an empty model catalog');
  return models;
}

export function providerStatusIndex(catalog) {
  const statuses = new Map();
  for (const [provider, p] of Object.entries(catalog.providers)) {
    if (!safeId(provider) || !record(p) || !record(p.models)) throw new Error('invalid models.dev provider');
    for (const [nativeModelId, model] of Object.entries(p.models)) {
      if (!safeId(nativeModelId) || !record(model)) throw new Error('invalid models.dev provider offering');
      const status = ['alpha','beta','active','deprecated','removed'].includes(model.status) ? model.status : null;
      statuses.set(JSON.stringify([provider,nativeModelId]), {provider,nativeModelId,status});
    }
  }
  return statuses;
}
