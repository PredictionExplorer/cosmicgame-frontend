/** Data helpers shared by the app client and the landing page’s native fetch reads. */

/** Hoists nested `Tx` fields (EvtLogId, BlockNum, TxHash, etc.) to the top level of a record. */
export const flattenTx = (item: unknown) => {
  if (!item || typeof item !== 'object') return item;
  const obj = item as Record<string, unknown>;
  if (obj.Tx && typeof obj.Tx === 'object') {
    const Tx = obj.Tx as Record<string, unknown>;
    const { Tx: _Tx, ...rest } = obj;
    return {
      ...rest,
      EvtLogId: Tx.EvtLogId,
      BlockNum: Tx.BlockNum,
      TxId: Tx.TxId,
      TxHash: Tx.TxHash,
      TimeStamp: Tx.TimeStamp,
      DateTime: Tx.DateTime,
    };
  }
  return item;
};

/** Applies {@link flattenTx} to every element of an array, returning `[]` for non-array input. */
export const flattenTxArray = <T>(items: unknown): T[] => {
  if (!Array.isArray(items)) return [] as T[];
  return items.map((item) => flattenTx(item)) as T[];
};

/**
 * Checks the backend response envelope for soft errors.
 * The Go API returns `{ status: 1, error: "" }` on success and
 * `{ status: 0, error: "..." }` on logical failure (still HTTP 200).
 * Throws with the backend message when the response signals failure.
 */
export function assertApiBody(body: unknown): void {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    if ('status' in body && body.status !== undefined && Number(body.status) !== 1) {
      const msg =
        'error' in body && typeof body.error === 'string' && body.error
          ? body.error
          : 'API returned an error';
      throw new Error(msg);
    }
    if ('error' in body && typeof body.error === 'string' && body.error) {
      throw new Error(body.error);
    }
  }
}
