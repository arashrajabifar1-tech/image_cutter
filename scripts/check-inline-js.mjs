import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const html = fs.readFileSync('index.html', 'utf8');
const serviceWorker = fs.readFileSync('sw.js', 'utf8');
const release = '3.5.1';
const faviconHref = html.match(/<link[^>]*rel=["']icon["'][^>]*href=["']([^"']+)["']/i)?.[1];
if (!faviconHref || !fs.existsSync(path.resolve(faviconHref))) throw new Error('Missing local SVG favicon asset.');
const scriptRefs = [...html.matchAll(/<script\b([^>]*)\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi)]
  .map(([, , src]) => src);
const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs, body]) => !/\bsrc\s*=/.test(attrs) && body.trim());
if (inlineScripts.length) throw new Error('Inline JavaScript must stay out of index.html.');
if (scriptRefs.length !== 4) throw new Error('Expected four ordered external JavaScript files.');
const scripts = scriptRefs.map(src => {
  const file = path.resolve(src);
  if (!file.startsWith(path.resolve('assets/js') + path.sep) || !fs.existsSync(file)) {
    throw new Error('Missing or unsafe JavaScript asset: ' + src);
  }
  const source = fs.readFileSync(file, 'utf8');
  new vm.Script(source, { filename: src });
  return source;
});
const cssRefs = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi)].map(([, href]) => href);
if (cssRefs.length !== 3) throw new Error('Expected three ordered external CSS layers.');
for (const href of cssRefs) {
  const file = path.resolve(href);
  if (!file.startsWith(path.resolve('assets/css') + path.sep) || !fs.existsSync(file)) {
    throw new Error('Missing or unsafe CSS asset: ' + href);
  }
}
new vm.Script(serviceWorker, { filename: 'sw.js' });

const source = html + '\n' + scripts.join('\n');
const required = [
  ['release title', 'Tizandish ' + release],
  ['visible release badge', 'نسخه ' + release],
  ['self-test release marker', 'Self-test v' + release],
  ['same-origin viewpoint API route', 'value="/api/viewpoint"'],
  ['worker-proxied inference', 'proxyToWorker:true'],
  ['WebGPU capability detection', 'detectWebGPU()'],
  ['AI input memory limit', 'AI_MAX=1600']
];
for (const [label, marker] of required) {
  if (!source.includes(marker)) throw new Error('Missing required guard: ' + label);
}
if ((source.match(/mode:'cors',credentials:'omit'/g) || []).length < 3) {
  throw new Error('All external image/API fetch paths must use CORS without credentials.');
}
if (!serviceWorker.includes('staticimgly.com/@imgly/background-removal-data/1.7.0/dist/')) {
  throw new Error('Version-pinned model cache scope is missing.');
}
if (!serviceWorker.includes('tizandish-ai-models-')) {
  throw new Error('AI model cache namespace is missing.');
}
console.log('PASS syntax: ' + scripts.length + ' external JS files + service worker; ' + cssRefs.length + ' CSS layers; release ' + release);
