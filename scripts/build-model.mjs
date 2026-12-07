// Build public/models/body.glb from BodyParts3D: one named node per organ and context layer.
// Raw data: ~/.cache/agent-anatomy/bp3d (see README). Credit: BodyParts3D, © DBCLS, CC BY 4.0.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { quantize, meshopt, reorder } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { assignGroups, readConcepts } from './model/groups.mjs'
import { parseObj } from './model/obj.mjs'
import { selectEarTriangles } from './model/ears.mjs'
import { lungShell } from './model/lungShell.mjs'

const BP = path.join(os.homedir(), '.cache/agent-anatomy/bp3d')
const OUT = 'public/models/body.glb'
const MAX_BYTES = 8 * 1024 * 1024

const partofDir = path.join(BP, 'meshes/partof_BP3D_4.0_obj_99')
if (!fs.existsSync(partofDir)) { console.error(`Missing ${partofDir}. Download partof_BP3D_4.0_obj_99.zip first (see README).`); process.exit(1) }
const partof = readConcepts(fs.readFileSync(path.join(BP, 'partof_element_parts.txt'), 'utf8'))
const isaDir = path.join(BP, 'meshes/isa_BP3D_4.0_obj_99')
const hasIsa = fs.existsSync(isaDir) && fs.existsSync(path.join(BP, 'isa_element_parts.txt'))
const isa = hasIsa ? readConcepts(fs.readFileSync(path.join(BP, 'isa_element_parts.txt'), 'utf8')) : new Map()
if (!hasIsa) console.log('isa archive not found: building without muscles and peripheral nerves')

// one namespace for both trees: prefix isa concepts so they never collide with part-of names
const concepts = new Map([...partof, ...[...isa].map(([k, v]) => ['isa:' + k, v])])
const fileDir = (id) => (fs.existsSync(path.join(partofDir, id + '.obj')) ? partofDir : isaDir)

// claim order matters (see plan Task 2)
const GROUPS = [
  ['memory', ['left hippocampus', 'right hippocampus', 'left parahippocampal gyrus', 'right parahippocampal gyrus']],
  ['brain', ['brain']],
  ['heart', ['heart']],
  ['eyes', ['left eyeball', 'right eyeball']],
  ['immune', ['thymus']],
  ['lungs-left', ['left lung']],
  ['lungs-right', ['right lung']],
  ['nerves', ['spinal cord', ...(hasIsa ? ['isa:nerve'] : [])]],
  ['muscles', hasIsa ? ['isa:muscle organ'] : []],
  ['hands', ['skeleton of left hand proper', 'skeleton of right hand proper']],
  ['skeleton', ['skeleton (in vivo)']],
  ['gut', ['alimentary system', 'urinary system']],
  ['vessels', ['cardiovascular system']],
  ['skin', ['skin']],
]
const RATIO = { eyes: 0.15, heart: 0.6, skin: 0.5, skeleton: 0.3, vessels: 0.35, gut: 0.35, brain: 0.45, 'lungs-left': 0.4, 'lungs-right': 0.4, muscles: 0.3 }
const ORGANS = new Set(['brain', 'heart', 'ears', 'eyes', 'hands', 'muscles', 'nerves', 'lungs', 'memory', 'skin', 'immune', 'voice'])

function mergeParts(ids) {
  const parts = ids.map((id) => parseObj(fs.readFileSync(path.join(fileDir(id), id + '.obj'), 'utf8')))
  const nv = parts.reduce((s, p) => s + p.positions.length, 0), nf = parts.reduce((s, p) => s + p.indices.length, 0)
  const positions = new Float32Array(nv), normals = new Float32Array(nv), indices = new Uint32Array(nf)
  let vo = 0, fo = 0
  for (const p of parts) {
    positions.set(p.positions, vo); if (p.normals) normals.set(p.normals, vo)
    const base = vo / 3
    for (let i = 0; i < p.indices.length; i++) indices[fo + i] = p.indices[i] + base
    vo += p.positions.length; fo += p.indices.length
  }
  return { positions, normals, indices }
}

function simplify(mesh, ratio) {
  if (ratio >= 1 || mesh.indices.length === 0) return mesh
  const target = Math.floor((mesh.indices.length * ratio) / 3) * 3
  const [idx] = MeshoptSimplifier.simplify(mesh.indices, mesh.positions, 3, target, 0.0004)
  return compact({ ...mesh, indices: idx })
}

// drop unused vertices, optionally keeping only some triangles
function compact(mesh, triangles = null) {
  const tri = triangles ?? Array.from({ length: mesh.indices.length / 3 }, (_, i) => i)
  const remap = new Int32Array(mesh.positions.length / 3).fill(-1)
  let k = 0
  const I = new Uint32Array(tri.length * 3)
  tri.forEach((t, j) => { for (let c = 0; c < 3; c++) { const i = mesh.indices[t * 3 + c]; if (remap[i] < 0) remap[i] = k++; I[j * 3 + c] = remap[i] } })
  const P = new Float32Array(k * 3), N = new Float32Array(k * 3)
  for (let i = 0; i < remap.length; i++) if (remap[i] >= 0) { P.set(mesh.positions.subarray(i * 3, i * 3 + 3), remap[i] * 3); N.set(mesh.normals.subarray(i * 3, i * 3 + 3), remap[i] * 3) }
  return { positions: P, normals: N, indices: I }
}

function pointsOf(mesh) { const pts = []; for (let i = 0; i < mesh.positions.length; i += 3) pts.push([mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]]); return pts }

await MeshoptSimplifier.ready
await MeshoptEncoder.ready
const groups = assignGroups(GROUPS, concepts)
const built = {}
for (const [name] of GROUPS) {
  const ids = groups.get(name)
  if (!ids.length) continue
  built[name] = simplify(mergeParts(ids), RATIO[name] ?? 1)
}

// ears: carve from the skin
{
  const skin = built.skin
  let maxY = -Infinity
  for (let i = 1; i < skin.positions.length; i += 3) maxY = Math.max(maxY, skin.positions[i])
  const head = { minX: Infinity, maxX: -Infinity, minY: maxY - 0.22, maxY }
  for (let i = 0; i < skin.positions.length; i += 3) if (skin.positions[i + 1] > head.minY) { head.minX = Math.min(head.minX, skin.positions[i]); head.maxX = Math.max(head.maxX, skin.positions[i]) }
  const ear = new Set(selectEarTriangles(skin.positions, skin.indices, head))
  const rest = []
  for (let t = 0; t < skin.indices.length / 3; t++) if (!ear.has(t)) rest.push(t)
  built.ears = compact(skin, [...ear])
  built.skin = compact(skin, rest)
}

// lungs: airways + a closed shell per side
const lungShells = ['lungs-left', 'lungs-right'].filter((n) => built[n]).map((n) => lungShell(pointsOf(built[n])))
const airways = ['lungs-left', 'lungs-right'].filter((n) => built[n]).map((n) => built[n])

// voice: an empty anchor at the top of the airways (trachea)
let voiceAt = [0, 0, 0]
{
  const pts = airways.flatMap(pointsOf).sort((a, b) => b[1] - a[1])
  const top = pts.slice(0, Math.max(1, Math.floor(pts.length * 0.05)))
  voiceAt = [0, 1, 2].map((k) => top.reduce((s, p) => s + p[k], 0) / top.length)
}

// write glTF
const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('body')
function prim(mesh) {
  return doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(mesh.positions).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(mesh.normals).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(mesh.indices).setBuffer(buffer))
}
function addNode(name, meshes, parent = scene) {
  const node = doc.createNode(name).setExtras({ organ: ORGANS.has(name) })
  if (meshes) node.setMesh(doc.createMesh(name).addPrimitive(prim(meshes)))
  parent.addChild(node)
  return node
}
const rows = []
const tris = (m) => m.indices.length / 3
for (const name of ['brain', 'memory', 'heart', 'eyes', 'ears', 'immune', 'nerves', 'muscles', 'hands', 'skeleton', 'gut', 'vessels', 'skin']) {
  if (!built[name]) continue
  addNode(name, built[name]); rows.push([name, tris(built[name])])
}
const lungs = addNode('lungs', null)
airways.forEach((m, i) => { addNode(`lungs-airways-${i}`, m, lungs); rows.push([`lungs-airways-${i}`, tris(m)]) })
lungShells.forEach((m, i) => { addNode(`lungs-shell-${i}`, m, lungs); rows.push([`lungs-shell-${i}`, tris(m)]) })
addNode('voice', null).setTranslation(voiceAt)

await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
fs.mkdirSync(path.dirname(OUT), { recursive: true })
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(OUT, doc)

console.table(Object.fromEntries(rows.map(([n, t]) => [n, { triangles: Math.round(t) }])))
const size = fs.statSync(OUT).size
console.log(`wrote ${OUT}: ${(size / 1e6).toFixed(2)} MB, ${Math.round(rows.reduce((s, r) => s + r[1], 0))} triangles`)
if (size > MAX_BYTES) { console.error('body.glb is over 8 MB'); process.exit(1) }
