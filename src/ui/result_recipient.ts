/** Which Beast got the EXP line? The battle view's `Unit.ref` is not always populated for player units, and the server uses the Beast id as the player unit's uid, so fall back to the id itself. */
export function recipientBeast<B extends { id: string }>(beasts: readonly B[], units: Readonly<Record<string, { ref?: string | null } | undefined>>, id: string): B | undefined {
  const ref = units[id]?.ref;
  return beasts.find((b) => b.id === ref) ?? beasts.find((b) => b.id === id);
}
