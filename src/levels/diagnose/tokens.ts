import { ORGAN_IDS, type OrganId } from '../../data/organs'

/** Organs Level 3 can offer as tokens: in the loaded body and with a rendered picture. */
export function tokenOrgans(meshes: Partial<Record<OrganId, unknown>>, pictures: Partial<Record<OrganId, unknown>>): OrganId[] {
  return ORGAN_IDS.filter((id) => meshes[id] && pictures[id])
}
