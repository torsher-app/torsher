interface Direction {
  sourceProfileId: string
  recipientProfileId: string
}

interface PendingGrant extends Direction {
  deviceId: string
}

const pending = new Set<PendingGrant>()

export function beginSharedWatchlistGrant(grant: PendingGrant) {
  cancelPendingSharedWatchlistGrants(grant)
  pending.add(grant)

  return {
    active: () => pending.has(grant),
    cancel: () => {
      pending.delete(grant)
    },
  }
}

export function cancelPendingSharedWatchlistGrants(
  filter: Direction | { deviceId: string } | { profileId: string },
) {
  for (const grant of pending) {
    const matches
      = 'sourceProfileId' in filter
        ? grant.sourceProfileId === filter.sourceProfileId
        && grant.recipientProfileId === filter.recipientProfileId
        : 'deviceId' in filter
          ? grant.deviceId === filter.deviceId
          : grant.sourceProfileId === filter.profileId
            || grant.recipientProfileId === filter.profileId

    if (matches)
      pending.delete(grant)
  }
}
