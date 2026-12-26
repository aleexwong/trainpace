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
 * Remove a user's data before their auth account is deleted, GPX uploads
 * included. If a Firestore step is denied the whole call rejects, and the
 * caller must not delete the account.
 *
 * `deleteFile` removes one file from Storage and resolves if it is already
 * gone. If it rejects, that route stays as a hidden doc (nobody else can open
 * it) that still points at the file, so the file can be found and removed
 * later. A Storage problem must not stop someone from deleting their account.
 */
export async function deleteUserData(
  db: Firestore,
  userId: string,
  deleteFile: (storagePath: string) => Promise<void>
): Promise<void> {
  const deleteUploads = async () => {
    const uploads = await getDocs(
      query(collection(db, "gpx_uploads"), where("userId", "==", userId))
    );
    await Promise.all(
      uploads.docs.map(async (d) => {
        const storagePath: unknown = d.data().storageRef;
        try {
          if (typeof storagePath === "string" && storagePath) {
            await deleteFile(storagePath);
          }
        } catch (err) {
          console.error("Could not delete GPX file:", err);
          await updateDoc(d.ref, { deleted: true, deletedAt: Date.now() });
          return;
        }
        await deleteDoc(d.ref);
      })
    );
  };

  await Promise.all([
    ...HARD_DELETE_COLLECTIONS.map(async (col) => {
      const q = query(collection(db, col), where("userId", "==", userId));
      const snapshot = await getDocs(q);
      await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
    }),
    deleteDoc(doc(db, "user_training_goals", userId)),
    deleteUploads(),
  ]);
}
