import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

// 把脚本、样式和画册一起装进一个网页，让收到礼物的人双击即可打开。
const bundle = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', platform: 'browser', target: 'es2020', minify: true, write: false, legalComments: 'inline', loader: { '.webp': 'dataurl' } });
const [template, css] = await Promise.all([readFile('src/page.html', 'utf8'), readFile('src/style.css', 'utf8')]);
const script = bundle.outputFiles[0].text.replace(/[ \t]+$/gm, '').replace(/<\/script/gi, '<\\/script');
const page = template.replace('/* ROOM_STYLE */', () => css).replace('/* ROOM_GAME */', () => script);
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', page);
console.info('已生成可离线打开的 dist/index.html');
