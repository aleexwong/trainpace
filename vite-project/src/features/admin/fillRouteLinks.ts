import {
  collection,
  doc,
  documentId,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  writeBatch,
  type Firestore,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from "firebase/firestore";

// Uploads can hold up to 1 MB of GPX each, so read them in small pages.
const PAGE_SIZE = 25;

/**
 * Write route_links/{shortId} for every route whose short id is not its doc
 * id, so links shared before that change keep opening. Admin only (the rules
 * check). Safe to run again: it writes the same docs. Returns how many links
 * it wrote.
 */
export async function fillRouteLinks(
  db: Firestore,
  pageSize = PAGE_SIZE
): Promise<number> {
  let written = 0;
  let last: QueryDocumentSnapshot | null = null;

  for (;;) {
    const page: QuerySnapshot = await getDocs(
      query(
        collection(db, "gpx_uploads"),
        orderBy(documentId()),
        ...(last ? [startAfter(last)] : []),
        limit(pageSize)
      )
    );
    if (page.empty) return written;

    const batch = writeBatch(db);
    for (const route of page.docs) {
      const { shortId, deleted } = route.data();
      if (deleted === true || typeof shortId !== "string" || !shortId) continue;
      if (shortId === route.id) continue;
      batch.set(doc(db, "route_links", shortId), { docId: route.id });
      written++;
    }
    await batch.commit();
    last = page.docs[page.docs.length - 1];
  }
}
