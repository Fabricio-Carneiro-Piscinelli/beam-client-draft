/** First error of a TanStack Form field, once the person has touched it (or tried to submit). */
export function fieldError(meta: { isTouched: boolean; errors: ReadonlyArray<{ message?: string } | string | undefined> }) {
  if (!meta.isTouched) return undefined;
  const first = meta.errors[0];
  return typeof first === 'string' ? first : first?.message;
}
