import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const stylesheet = '<link rel="stylesheet" href="/vitrine/legado.css">';
const pages = new Map([
  ['studio/index.html', 'studio'], ['flow.html', 'flow'], ['editor/index.html', 'editor'],
  ['lite/index.html', 'lite'], ['cast.html', 'cast'], ['lore.html', 'flow'], ['klaq.html', 'cast'],
  ['faq.html', 'documento'], ['termos.html', 'documento'], ['privacidade.html', 'documento'],
  ['extensoes.html', 'documento'], ['ferramentas.html', 'documento'], ['producoes.html', 'documento'],
]);
for (const item of await readdir(join(root, 'blog'), { recursive: true, withFileTypes: true })) {
  if (!item.isFile() || item.name !== 'index.html') continue;
  const prefix = join(root, 'blog');
  const nested = item.parentPath.slice(prefix.length).replaceAll('\\', '/');
  pages.set(`blog${nested}/index.html`, 'blog');
}

for (const [page, variant] of pages) {
  const path = join(root, page);
  const text = await readFile(path, 'utf8');
  if (text.includes(stylesheet)) {
    if (!text.includes(`vitrine-integrada vitrine-${variant}`)) throw new Error(`Classe ausente: ${page}`);
    continue;
  }
  if (!/<\/head>/i.test(text) || !/<body\b[^>]*>/i.test(text)) throw new Error(`Documento incompleto: ${page}`);
  const updated = text.replace(/<\/head>/i, `${stylesheet}$&`).replace(/<body\b[^>]*>/i, tag => {
    const classes = `vitrine-integrada vitrine-${variant}`;
    return /\bclass="[^"]*"/.test(tag) ? tag.replace(/\bclass="([^"]*)"/, `class="$1 ${classes}"`) : tag.replace(/>$/, ` class="${classes}">`);
  });
  await writeFile(path, updated);
}
console.log(`${pages.size} documentos públicos usam o tema compartilhado.`);
