// A closed surface around a lung's airway tree: the convex hull of its points, welded and indexed.
import * as THREE from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function lungShell(points) {
  const geo = mergeVertices(new ConvexGeometry(points.map((p) => new THREE.Vector3(...p))).deleteAttribute('normal').deleteAttribute('uv'))
  geo.computeVertexNormals()
  return {
    positions: new Float32Array(geo.getAttribute('position').array),
    normals: new Float32Array(geo.getAttribute('normal').array),
    indices: new Uint32Array(geo.getIndex().array),
  }
}
