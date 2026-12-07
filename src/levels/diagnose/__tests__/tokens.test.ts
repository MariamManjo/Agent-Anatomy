import { describe, it, expect } from 'vitest'
import { tokenOrgans } from '../tokens'

describe('tokenOrgans', () => {
  it('offers every organ that has a mesh and a picture, skin (permissions) included', () => {
    const meshes = { brain: {}, skin: {}, heart: {} }
    const pics = { brain: 1, skin: 1, heart: 1 }
    expect(tokenOrgans(meshes, pics)).toEqual(['brain', 'heart', 'skin'])
  })
  it('leaves out organs the body did not load or could not picture', () => {
    expect(tokenOrgans({ brain: {}, heart: {} }, { brain: 1 })).toEqual(['brain'])
  })
})
