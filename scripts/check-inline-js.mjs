import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync('index.html', 'utf8');
const serviceWorker = fs.readFileSync('sw.js', 'utf8');
const release = '3.5.1';
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs]) => !/\bsrc\s*=/.test(attrs))
  .map(([, , body]) => body)
  .filter(body => body.trim());

if (!scripts.length) throw new Error('No inline JavaScript blocks found.');
scripts.forEach((source, index) => new vm.Script(source, { filename: 'index.inline-' + (index + 1) + '.js' }));
new vm.Script(serviceWorker, { filename: 'sw.js' });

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
  if (!html.includes(marker)) throw new Error('Missing required guard: ' + label);
}
if ((html.match(/mode:'cors',credentials:'omit'/g) || []).length < 3) {
  throw new Error('All external image/API fetch paths must use CORS without credentials.');
}
if (!serviceWorker.includes('staticimgly.com/@imgly/background-removal-data/1.7.0/dist/')) {
  throw new Error('Version-pinned model cache scope is missing.');
}
if (!serviceWorker.includes('tizandish-ai-models-')) {
  throw new Error('AI model cache namespace is missing.');
}
console.log('PASS syntax: ' + scripts.length + ' inline scripts + service worker; release ' + release);
