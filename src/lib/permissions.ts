interface SessionIdentity {
  user: {
    id: string;
  };
}

/** All signed-in users can edit the shared catalogue in this instance. */
export function canEditContent(session: SessionIdentity | null): boolean {
  return Boolean(session?.user.id);
}
