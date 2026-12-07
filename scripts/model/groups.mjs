// Map organ groups to BodyParts3D element files. An element belongs to the first group that claims it.
export function assignGroups(groups, concepts) {
  const claimed = new Set()
  const out = new Map()
  for (const [name, conceptNames] of groups) {
    const ids = []
    for (const c of conceptNames) for (const id of concepts.get(c) ?? []) if (!claimed.has(id)) { claimed.add(id); ids.push(id) }
    out.set(name, ids)
  }
  return out
}

// "concept id \t name \t element file id" table -> Map(name -> Set(file ids))
export function readConcepts(text) {
  const map = new Map()
  for (const line of text.split('\n').slice(1)) {
    const [, name, file] = line.split('\t')
    if (!name || !file) continue
    if (!map.has(name)) map.set(name, new Set())
    map.get(name).add(file.trim())
  }
  return map
}
