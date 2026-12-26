/** Null when the rules deny the read: to a visitor, that is "not found". */
export async function nullIfDenied<T>(read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch (err) {
    if ((err as { code?: string })?.code === "permission-denied") return null;
    throw err;
  }
}
