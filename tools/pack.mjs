/** Construye un único documento que no necesita servidor ni conexión. */
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname } from 'node:path';

const base=fileURLToPath(new URL('../',import.meta.url));
const read=(path,enc='utf8')=>readFile(resolve(base,path),enc);
const types={'.svg':'image/svg+xml','.webp':'image/webp','.woff':'font/woff'};
async function uri(path) {
  return 'data:'+types[extname(path)]+';base64,'+await read(path,'base64');
}
let html=(await read('index.html')).replace(/((?:href|src)="[\w.-]+)\?v=[\w.-]+"/g,'$1"');
let css=await read('style.css');
for(const [match,path] of css.matchAll(/url\((assets\/[\w.-]+)\)/g)){
  css=css.replaceAll(match,'url('+await uri(path)+')');
}
html=html.replace('assets/lumbre.svg',await uri('assets/lumbre.svg'))
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>');
for(const [match,path] of html.matchAll(/<script src="([\w.-]+)"><\/script>/g)){
  const source=(await read(path)).replace(/<\/script/gi,'<\\/script');
  html=html.replace(match,()=>'<script>\n'+source+'\n</script>');
}
const license=await read('assets/OFL-Lora.txt')+'\n'+await read('assets/OFL-DM-Sans.txt');
html=html.replace('</head>',()=>'<\x21--\n'+license.replaceAll('--','—')+'\n-->\n</head>');
if(/(?:src|href)="(?!data:)|url\(assets\//i.test(html))throw new Error('Quedan referencias externas');
await mkdir(resolve(base,'dist'),{recursive:true});
await writeFile(resolve(base,'dist/Lumbre.html'),html);
console.log('dist/Lumbre.html · '+Buffer.byteLength(html)+' bytes');
