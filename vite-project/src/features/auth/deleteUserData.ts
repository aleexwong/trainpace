import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  type Firestore,
} from "firebase/firestore";

/**
 * Collections whose docs carry a `userId` field and are hard-deleted with
 * the account. Each one is cleaned up with a `where("userId", "==", uid)`
 * query, so its rule must allow that list query for the owner.
 * `firestore-tests/rules.test.ts` runs this function against the real
 * rules, so a collection added here whose rule denies the query fails CI.
 *
 * user_training_goals is not in this list on purpose: its rule is keyed on
 * the doc id, so a userId query is denied. It is deleted by id below.
 */
export const HARD_DELETE_COLLECTIONS = [
  "user_pace_plans",
  "user_fuel_plans",
  "user_bookmarks",
  "user_training_plans",
] as const;

/**
 * Remove a user's Firestore data before their auth account is deleted.
 * GPX uploads are soft-deleted (they can be shared by link). If any step is
 * denied the whole call rejects, and the caller must not delete the account.
 */
export async function deleteUserData(db: Firestore, userId: string): Promise<void> {
  await Promise.all([
    ...HARD_DELETE_COLLECTIONS.map(async (col) => {
      const q = query(collection(db, col), where("userId", "==", userId));
      const snapshot = await getDocs(q);
      await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
    }),
    deleteDoc(doc(db, "user_training_goals", userId)),
    (async () => {
      const gpxQuery = query(collection(db, "gpx_uploads"), where("userId", "==", userId));
      const gpxSnapshot = await getDocs(gpxQuery);
      await Promise.all(
        gpxSnapshot.docs.map((d) => updateDoc(d.ref, { deleted: true, deletedAt: Date.now() }))
      );
    })(),
  ]);
}
