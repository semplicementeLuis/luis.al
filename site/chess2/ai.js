importScripts('/chess2/engine.js?v=a9016d222c');
const run = d => d.type === 'think' ? Engine.think(d.S, d.opts) : Engine.choosePatch(d.S, d.pair, d.chooser, d.ms);
onmessage = e => postMessage({ id: e.data.id, r: run(e.data) });
