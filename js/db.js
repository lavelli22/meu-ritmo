// Armazenamento local (IndexedDB, o banco de dados do próprio navegador). Nada sai do aparelho.
import { buildIndex } from './calc.js';

export const TYPES = ['habits', 'habitLogs', 'water', 'sleep', 'mood', 'careSteps', 'careLogs', 'products', 'skinNotes', 'hairPlan', 'hairEvents',
  'meds', 'medLogs', 'books', 'readings', 'quotes', 'knowledge', 'tasks', 'notes', 'exercises', 'measures', 'goals', 'goalLogs',
  'cycles', 'assessments', 'cycleGoals', 'wins', 'diary', 'periods', 'periodDays',
  'fitDays', 'workouts', 'liftLogs', 'menus', 'mealLogs', 'words', 'speechDays', 'money'];

// Registros que deixam de fazer sentido quando o item principal é excluído.
export const CHILDREN = {
  habits: [['habitLogs', 'habitId'], ['goals', 'habitId']], careSteps: [['careLogs', 'stepId']], meds: [['medLogs', 'medId']],
  books: [['readings', 'bookId']], goals: [['goalLogs', 'goalId']],
  cycles: [['assessments', 'cycleId'], ['cycleGoals', 'cycleId']],
};

export const D = { settings: {} };
let db;
const listeners = [];
export const onChange = f => listeners.push(f);
const changed = quiet => { D.idx = buildIndex(D); if (!quiet) listeners.forEach(f => f()); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function tx(stores, work) {
  return new Promise((ok, fail) => {
    const t = db.transaction(stores, 'readwrite');
    t.oncomplete = () => ok(); t.onerror = () => fail(t.error); t.onabort = () => fail(t.error || new Error('Gravação cancelada'));
    work(t);
  });
}
export async function open() {
  db = await new Promise((ok, fail) => {
    const r = indexedDB.open('meu-ritmo', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('records', { keyPath: 'id' }); r.result.createObjectStore('photos', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
    r.onblocked = () => fail(new Error('Feche outras janelas do app e tente de novo.'));
  });
  db.onversionchange = () => db.close();
  await load();
}
const getAll = store => new Promise((ok, fail) => { const r = db.transaction(store).objectStore(store).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
async function load() {
  for (const t of TYPES) D[t] = [];
  D.settings = { id: 'settings', type: 'settings' };
  for (const r of await getAll('records')) { if (r.type === 'settings') D.settings = r; else if (D[r.type]) D[r.type].push(r); }
  D.idx = buildIndex(D);
}
export const get = (type, id) => D[type].find(r => r.id === id);

// Grava vários registros numa única transação: ou entram todos, ou nenhum. Com quiet, a tela não é redesenhada.
export const saveMany = (type, list, quiet) => saveAll(list.map(r => [type, r]), quiet);
// Igual, mas aceita tipos diferentes na mesma transação: [[tipo, registro], ...].
export async function saveAll(entries, quiet) {
  const now = Date.now();
  const rows = entries.map(([type, r]) => ({ ...r, id: r.id || uid(), type, createdAt: r.createdAt || now, updatedAt: now }));
  await tx(['records'], t => rows.forEach(r => t.objectStore('records').put(r)));
  for (const r of rows) { const l = D[r.type], i = l.findIndex(x => x.id === r.id); if (i < 0) l.push(r); else l[i] = r; }
  changed(quiet);
  if (!D.settings.persistAsked) { D.settings.persistAsked = true; navigator.storage?.persist?.().catch(() => {}); }
  return rows;
}
export const save = async (type, rec) => (await saveMany(type, [rec]))[0];
export async function saveSettings(patch, quiet) {
  const next = { ...D.settings, ...patch, id: 'settings', type: 'settings' };
  await tx(['records'], t => t.objectStore('records').put(next));
  D.settings = next; changed(quiet);
}
export function related(type, id) {
  const out = [];
  for (const [t, key] of CHILDREN[type] || []) for (const r of D[t]) if (r[key] === id) out.push([t, r], ...related(t, r.id));
  return out;
}
const photosOf = r => (r.type === 'assessments' ? r.photos || [] : []);
// Exclui e devolve uma função que desfaz a exclusão.
export async function remove(type, id) {
  const rec = get(type, id);
  if (!rec) return async () => {};
  const all = [[type, rec], ...related(type, id)];
  const photos = [];
  for (const [, r] of all) for (const p of photosOf(r)) { const x = await getPhoto(p); if (x) photos.push(x); }
  await tx(['records', 'photos'], t => { all.forEach(([, r]) => t.objectStore('records').delete(r.id)); photos.forEach(p => t.objectStore('photos').delete(p.id)); });
  const ids = new Set(all.map(([, r]) => r.id));
  for (const t of new Set(all.map(a => a[0]))) D[t] = D[t].filter(r => !ids.has(r.id));
  changed();
  return async () => {
    await tx(['records', 'photos'], t => { all.forEach(([, r]) => t.objectStore('records').put(r)); photos.forEach(p => t.objectStore('photos').put(p)); });
    all.forEach(([t, r]) => D[t].push(r)); changed();
  };
}
export const getPhoto = id => new Promise((ok, fail) => { const r = db.transaction('photos').objectStore('photos').get(id); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
export async function addPhoto(data) { const p = { id: uid(), data }; await tx(['photos'], t => t.objectStore('photos').put(p)); return p.id; }
export const dropPhotos = ids => (ids.length ? tx(['photos'], t => ids.forEach(i => t.objectStore('photos').delete(i))) : Promise.resolve());

/* ---------- Backup ---------- */
export async function exportAll() {
  return { app: 'meu-ritmo', version: 1, exportedAt: new Date().toISOString(), records: await getAll('records'), photos: await getAll('photos') };
}
// Confere o arquivo inteiro antes de tocar nos dados atuais.
export function checkBackup(o) {
  if (!o || o.app !== 'meu-ritmo' || !Array.isArray(o.records) || !Array.isArray(o.photos)) throw new Error('Este arquivo não é um backup do Meu Ritmo.');
  if (o.version !== 1) throw new Error('Backup de uma versão mais nova do app. Atualize o app e tente de novo.');
  const okId = x => x && typeof x.id === 'string' && /^[\w-]{1,60}$/.test(x.id);
  if (!o.records.every(r => okId(r) && (r.type === 'settings' ? r.id === 'settings' : TYPES.includes(r.type)))) throw new Error('Backup com registros inválidos. Nada foi alterado.');
  if (!o.photos.every(p => okId(p) && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.data))) throw new Error('Backup com fotos inválidas. Nada foi alterado.');
  return { records: o.records.filter(r => r.type !== 'settings').length, photos: o.photos.length, date: o.exportedAt };
}
export async function restore(o, replace) {
  checkBackup(o);
  await tx(['records', 'photos'], t => {
    const r = t.objectStore('records'), p = t.objectStore('photos');
    if (replace) { r.clear(); p.clear(); }
    o.records.forEach(x => { if (replace || x.type !== 'settings') r.put(x); });
    // Ao juntar, as categorias de livro criadas no outro aparelho vêm com os livros.
    const mine = D.settings.reading?.custom || [], more = replace ? [] : (o.records.find(x => x.type === 'settings')?.reading?.custom || []).filter(g => g?.id && !mine.some(x => x.id === g.id));
    if (more.length) r.put({ ...D.settings, id: 'settings', type: 'settings', reading: { ...D.settings.reading, custom: [...mine, ...more] } });
    o.photos.forEach(x => p.put(x));
  });
  await load(); changed();
}
export async function wipe() { await tx(['records', 'photos'], t => { t.objectStore('records').clear(); t.objectStore('photos').clear(); }); await load(); changed(); }
