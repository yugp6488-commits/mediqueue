/**
 * Recursively turn BSON Dates into ISO strings for JSON responses.
 *
 * Note: JSON.stringify khud Date.prototype.toJSON() pehle call kar leta hai,
 * isliye replacer ko value pehle se hi ISO string milti hai (v instanceof Date kabhi true nahi hota).
 * Result sahi aata hai, bas replacer asal me kuch nahi karta. Neeche wala `this[key]` check
 * original Date tak pahunchta hai, taaki intent explicit rahe.
 *
 * Side effects (jaan lo): `undefined` keys hat jati hain (department: undefined -> key gayab),
 * NaN/Infinity -> null, aur return type T hai jabki Dates ab string ban chuki hoti hain.
 */
export function toApiJson<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, function (this: Record<string, unknown>, key, v) {
      const original = this[key]
      return original instanceof Date ? original.toISOString() : v
    }),
  ) as T
}

/** Mongo ka `_id` hata kar `id` (string) bana deta hai. */
export function stripId<T extends { _id: unknown }>(
  doc: T,
): Omit<T, '_id'> & { id: string } {
  const { _id, ...rest } = doc
  // id pehle rakhi hai, to agar doc me already `id` field ho to wo override kar degi
  return { id: String(_id), ...(rest as Omit<T, '_id'>) }
}
