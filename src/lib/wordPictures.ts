import { useSyncExternalStore } from 'react';

/*
 * Pictures the learner picked for hard words. They are too large for the
 * progress storage (localStorage has a few megabytes in all), so they live in
 * IndexedDB, scaled down; without it the word simply keeps its own picture.
 */
const DB_NAME = 'etudier-word-pictures';
const STORE = 'pictures';
const WIDTH = 560;
const HEIGHT = 373;

let pictures: ReadonlyMap<string, string> = new Map();
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function setPictures(next: ReadonlyMap<string, string>): void {
  pictures = next;
  listeners.forEach((listener) => listener());
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB недоступна'));
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => T): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const result = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error ?? new Error('Не удалось сохранить картинку'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Не удалось сохранить картинку'));
    });
  } finally {
    database.close();
  }
}

/** Reads the saved pictures once, on the first word shown. */
function loadPictures(): Promise<void> {
  if (loading) return loading;
  if (typeof indexedDB === 'undefined') return (loading = Promise.resolve());
  loading = (async () => {
    const loaded = new Map<string, string>();
    await withStore('readonly', (store) => {
      const cursor = store.openCursor();
      cursor.onsuccess = () => {
        const entry = cursor.result;
        if (!entry) return;
        if (typeof entry.key === 'string' && typeof entry.value === 'string') loaded.set(entry.key, entry.value);
        entry.continue();
      };
    });
    // A picture chosen while the list was loading wins.
    if (loaded.size > 0) setPictures(new Map([...loaded, ...pictures]));
  })().catch(() => undefined);
  return loading;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  void loadPictures();
  return () => { listeners.delete(listener); };
}

/** The learner's own picture for a word, or null. */
export function useWordPicture(wordId: string): string | null {
  return useSyncExternalStore(subscribe, () => pictures.get(wordId) ?? null, () => null);
}

/** The middle 3:2 part of a picture of the given size. */
export function cropToFrame(width: number, height: number): { x: number; y: number; width: number; height: number } {
  const ratio = WIDTH / HEIGHT;
  if (width / height > ratio) {
    const cropped = height * ratio;
    return { x: (width - cropped) / 2, y: 0, width: cropped, height };
  }
  const cropped = width / ratio;
  return { x: 0, y: (height - cropped) / 2, width, height: cropped };
}

async function toPicture(file: File): Promise<string> {
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'));
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => { throw new Error('Этот файл не похож на картинку.'); });
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Не удалось обработать картинку.');
  const crop = cropToFrame(image.naturalWidth, image.naturalHeight);
  // A transparent PNG becomes a picture on white, not on black.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, WIDTH, HEIGHT);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export async function saveWordPicture(wordId: string, file: File): Promise<void> {
  const picture = await toPicture(file);
  await withStore('readwrite', (store) => { store.put(picture, wordId); });
  setPictures(new Map([...pictures, [wordId, picture]]));
}

export async function removeWordPicture(wordId: string): Promise<void> {
  await withStore('readwrite', (store) => { store.delete(wordId); });
  const next = new Map(pictures);
  next.delete(wordId);
  setPictures(next);
}
