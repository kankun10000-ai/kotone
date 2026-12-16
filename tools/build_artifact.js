// 公開用の1ファイル版を作る： node kotone/tools/build_artifact.js → kotone/dist/index.html
// base.css・app.js・data/*.json を index.html に埋めこみ、fetch('../data/…') を埋めこんだデータで返す
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), P = f => path.join(root, f);
const read = f => fs.readFileSync(P(f), 'utf8').replace(/^﻿/, '');
const data = {};
for (const f of ['units.json', 'story.json', 'cast.json', 'dishes.json', 'foods.json']) data[f] = JSON.parse(read('data/' + f));
for (const u of data['units.json'].units) if (u.file) data[u.file] = JSON.parse(read('data/' + u.file));
for (const u of data['units.json'].units) { try { data[`mock/${u.id}.json`] = JSON.parse(read(`data/mock/${u.id}.json`)); } catch {} }
for (const u of data['units.json'].units) { try { data[`drill/${u.id}.json`] = JSON.parse(read(`data/drill/${u.id}.json`)); } catch {} }
// 人物の画像も1ファイルに入れる（data: URL）
const imgs = data['cast.json'].images ?? {};
for (const [id, f] of Object.entries(imgs)) if (fs.existsSync(P('images/' + f))) imgs[id] = `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(P('images/' + f)).toString('base64');
const shim = `<script>window.__DATA=${JSON.stringify(data).replace(/</g, '\\u003c')};
(()=>{const f=window.fetch.bind(window);window.fetch=(u,...a)=>{const m=String(u).match(/\\.\\.\\/data\\/(.+)$/);if(m&&window.__DATA[m[1]])return Promise.resolve(new Response(JSON.stringify(window.__DATA[m[1]]),{headers:{'Content-Type':'application/json'}}));return f(u,...a)}})();</script>`;
let html = read('prototype/index.html')
  .replace('<link rel="stylesheet" href="base.css">', () => `<style>\n${read('prototype/base.css')}\n</style>`)
  .replace('<script src="app.js"></script>', () => `${shim}\n<script>\n${read('prototype/app.js').replace('../images/cover.jpg', 'data:image/jpeg;base64,' + fs.readFileSync(P('images/cover.jpg')).toString('base64'))}\n</script>`)
  .replace('<!doctype html>', '<!DOCTYPE html>');
fs.mkdirSync(P('dist'), { recursive: true });
fs.writeFileSync(P('dist/index.html'), html);
// GitHub Pages 用（docs/ フォルダから公開）
fs.mkdirSync(P('docs'), { recursive: true });
fs.writeFileSync(P('docs/index.html'), html);
console.log('dist/index.html', Math.round(html.length / 1024) + 'KB');
