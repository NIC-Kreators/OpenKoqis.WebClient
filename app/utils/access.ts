import type { ResourceResponse } from '~/api/types'

export const FALLBACK_RESOURCES: ResourceResponse[] = [
  { name: 'users', permissions: ['read', 'create', 'edit', 'grant', 'delete'] },
  { name: 'roles', permissions: ['read', 'create', 'edit', 'delete'] },
  { name: 'identities', permissions: ['read'] },
  { name: 'bins', permissions: ['read', 'edit'] },
  { name: 'devices', permissions: ['read', 'edit'] },
  { name: 'alerts', permissions: ['read', 'resolve', 'delete'] },
  { name: 'routes', permissions: ['read', 'edit'] },
  { name: 'pickups', permissions: ['read', 'create'] },
  { name: 'forecasts', permissions: ['read'] }
]

export interface SimpleRoleDomain {
  id: 'users' | 'bins' | 'routes'
  labelKey: string
  resourceAliases: string[]
}

export const SIMPLE_ROLE_DOMAINS: SimpleRoleDomain[] = [
  {
    id: 'users',
    labelKey: 'usersManagement.roleEditor.domains.users',
    resourceAliases: ['user', 'users', 'role', 'roles', 'identity', 'identities']
  },
  {
    id: 'bins',
    labelKey: 'usersManagement.roleEditor.domains.bins',
    resourceAliases: ['bin', 'bins', 'device', 'devices', 'alert', 'alerts']
  },
  {
    id: 'routes',
    labelKey: 'usersManagement.roleEditor.domains.routes',
    resourceAliases: ['route', 'routes', 'pickup', 'pickups', 'forecast', 'forecasts', 'driver', 'drivers']
  }
]

export function parseAccessSet(list: readonly string[] | null | undefined): Set<string> {
  const set = new Set<string>()
  for (const entry of list ?? []) {
    const [res, perms] = entry.split(':')
    if (!res || !perms) continue
    for (const p of perms.split(',')) {
      const trimmed = p.trim()
      if (trimmed) set.add(`${res.trim()}:${trimmed}`)
    }
  }
  return set
}

export function serializeAccessSet(set: ReadonlySet<string>): string[] {
  const map = new Map<string, string[]>()
  for (const item of set) {
    const [res, perm] = item.split(':')
    if (!res || !perm) continue
    const list = map.get(res) ?? []
    if (!list.includes(perm)) list.push(perm)
    map.set(res, list)
  }
  return Array.from(map.entries()).map(([res, perms]) => `${res}:${perms.join(',')}`)
}

export function countPermissions(list: readonly string[] | null | undefined): number {
  return parseAccessSet(list).size
}

export function buildSimpleRoleAccessSet(
  activeDomains: ReadonlySet<string>,
  readOnly: boolean,
  resources: readonly ResourceResponse[],
  canGrant?: (resource: string, permission: string) => boolean
): Set<string> {
  const next = new Set<string>()
  for (const dom of SIMPLE_ROLE_DOMAINS) {
    if (!activeDomains.has(dom.id)) continue
    for (const res of resources) {
      if (!dom.resourceAliases.includes(res.name.toLowerCase())) continue
      for (const perm of res.permissions) {
        if (readOnly && perm !== 'read') continue
        if (canGrant && !canGrant(res.name, perm)) continue
        next.add(`${res.name}:${perm}`)
      }
    }
  }
  return next
}

export function inferSimpleRoleState(
  accessSet: ReadonlySet<string>,
  resources: readonly ResourceResponse[],
  canGrant?: (resource: string, permission: string) => boolean
): {
  readOnly: boolean
  activeDomains: Set<string>
  isExactMatch: boolean
} {
  const activeDomains = new Set<string>()
  let hasWrite = false

  for (const dom of SIMPLE_ROLE_DOMAINS) {
    let domHasAny = false
    for (const res of resources) {
      if (!dom.resourceAliases.includes(res.name.toLowerCase())) continue
      for (const perm of res.permissions) {
        if (accessSet.has(`${res.name}:${perm}`)) {
          domHasAny = true
          if (perm !== 'read') hasWrite = true
        }
      }
    }
    if (domHasAny) activeDomains.add(dom.id)
  }

  const readOnly = activeDomains.size > 0 && !hasWrite
  const expected = buildSimpleRoleAccessSet(activeDomains, readOnly, resources, canGrant)

  let isExactMatch = expected.size === accessSet.size
  if (isExactMatch) {
    for (const key of expected) {
      if (!accessSet.has(key)) {
        isExactMatch = false
        break
      }
    }
  }

  return { readOnly, activeDomains, isExactMatch }
}

export function getUserInitials(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
  }
  return trimmed.slice(0, 2).toUpperCase()
}

const AVATAR_PALETTE_LIGHT = [
  { bg: '#DBEAFE', ink: '#1E3A8A' },
  { bg: '#DCFCE7', ink: '#14532D' },
  { bg: '#FEF3C7', ink: '#78350F' },
  { bg: '#FCE7F3', ink: '#831843' },
  { bg: '#E0E7FF', ink: '#312E81' },
  { bg: '#CCFBF1', ink: '#134E4A' }
] as const

const AVATAR_PALETTE_DARK = [
  { bg: 'rgba(59, 130, 246, 0.22)', ink: '#93C5FD' },
  { bg: 'rgba(76, 209, 55, 0.2)', ink: '#8CE868' },
  { bg: 'rgba(242, 169, 59, 0.22)', ink: '#FCD34D' },
  { bg: 'rgba(236, 72, 153, 0.22)', ink: '#F9A8D4' },
  { bg: 'rgba(129, 140, 248, 0.22)', ink: '#C7D2FE' },
  { bg: 'rgba(20, 184, 166, 0.22)', ink: '#5EEAD4' }
] as const

export function getAvatarTone(seed: string, dark: boolean): { bg: string; ink: string } {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  const palette = dark ? AVATAR_PALETTE_DARK : AVATAR_PALETTE_LIGHT
  return palette[Math.abs(hash) % palette.length]!
}
