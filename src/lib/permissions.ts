interface SessionIdentity {
  user: {
    id: string;
  };
}

/** All signed-in users can create their own catalogue content. */
export function canEditContent(session: SessionIdentity | null): boolean {
  return Boolean(session?.user.id);
}

/** Existing records can only be managed by their owner. */
export function canManageOwnedContent(session: SessionIdentity | null, ownerId: string): boolean {
  return canEditContent(session) && session?.user.id === ownerId;
}
