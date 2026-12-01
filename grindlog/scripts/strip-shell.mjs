// The claude.ai page wraps the published file in its own doctype/html/head/body,
// so keep only what goes inside them.
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
const html = readFileSync(file, 'utf8');
const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? '';
const body = html.match(/<body>([\s\S]*?)<\/body>/i)?.[1] ?? '';
const keep = head
  .split('\n')
  .filter((l) => !/<meta charset|<meta name="viewport"/i.test(l))
  .join('\n');
writeFileSync(file, `${keep.trim()}\n${body.trim()}\n`);
console.log('stripped page shell:', file);
