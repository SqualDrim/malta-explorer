import { readFile, writeFile } from 'node:fs/promises';
import { UserError } from './query.js';

/** Enregistre la clé dans .env, sur cet ordinateur, sans toucher aux autres lignes. */
export async function saveKey(key, file) {
  if (!/^[A-Za-z0-9]{20,128}$/.test(key)) throw new UserError('Cette clé n’a pas la forme attendue. Copiez « Your Private API Key » depuis votre compte SerpApi.');
  const old = await readFile(file, 'utf8').catch(() => '');
  const line = `SERPAPI_KEY=${key}`;
  const text = /^SERPAPI_KEY=.*$/m.test(old) ? old.replace(/^SERPAPI_KEY=.*$/m, line) : `${old}${old && !old.endsWith('\n') ? '\n' : ''}${line}\n`;
  await writeFile(file, text, { mode: 0o600 });
}
