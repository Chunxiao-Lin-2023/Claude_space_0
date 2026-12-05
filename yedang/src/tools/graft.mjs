/* node graft.mjs old.glb new_raw.glb out.glb : copy procedural PRIM meshes (and their OUTLINE shells) from new export into old model, under the same-named bone */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { copyToDocument, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
const [,, oldF, newF, outF] = process.argv;
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const A = await io.read(oldF), B = await io.read(newF);
const parentOf = (doc, n) => doc.getRoot().listNodes().find(p => p.listChildren().includes(n));
const prims = B.getRoot().listNodes().filter(n => n.getMesh() && !n.getSkin() && n.getMesh().listPrimitives().some(p => /^PRIM_/.test(p.getMaterial()?.getName() || '')));
const sel = [];
for (const n of prims) { const par = parentOf(B, n); sel.push([n, par]); const sib = par.listChildren().filter(c => c !== n && c.getMesh() && !c.getSkin() && /OUTLINE/.test(c.getMesh().listPrimitives()[0].getMaterial()?.getName() || '')); for (const s of sib) if (!sel.some(x => x[0] === s)) sel.push([s, par]); }
const map = copyToDocument(A, B, sel.map(x => x[0]));
let k = 0;
for (const [n, par] of sel) { const tgt = A.getRoot().listNodes().filter(x => x.getName() === par.getName()); if (tgt.length < 1) throw 'no bone ' + par.getName(); const c = map.get(n); c.setName('prim' + (k++)); tgt[0].addChild(c); }
for (const s of A.getRoot().listScenes()) for (const c of s.listChildren()) if (sel.some(x => map.get(x[0]) === c)) s.removeChild(c);
await A.transform(unpartition());
await io.write(outF, A); console.log('grafted', sel.length, 'nodes onto', [...new Set(sel.map(x => x[1].getName()))]);
