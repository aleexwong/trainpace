/**
 * Runs the app's Firestore queries against the real firestore.rules in the
 * emulator. Why: a list query that the rules deny fails as a whole, at run
 * time, with no error in the build. That is how "Delete Account" failed for
 * every user: one cleanup query on user_training_goals was denied.
 *
 * Run: npm run test:rules (starts the Auth + Firestore emulators).
 *
 * When you add a query to the app, add it to QUERIES below. The
 * "covers every query in src" test fails until you do.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
} from "firebase/auth";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
  type Query,
} from "firebase/firestore";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  deleteUserData,
  HARD_DELETE_COLLECTIONS,
} from "../src/features/auth/deleteUserData";
import { nullIfDenied } from "../src/lib/nullIfDenied";
import { fillRouteLinks } from "../src/features/admin/fillRouteLinks";

// useRouteLoader and its imports open the live app's Firebase on import. The
// tests pass their own emulator db instead.
vi.mock("@/lib/firebase", () => ({ db: {}, storage: {}, auth: {}, app: {} }));
import { resolveRouteDoc } from "../src/features/elevation/hooks/useRouteLoader";

const PROJECT_ID = "demo-trainpace";
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";

type User = { app: FirebaseApp; db: Firestore; uid: string };
const apps: FirebaseApp[] = [];

function connectDb(app: FirebaseApp): Firestore {
  const db = initializeFirestore(app, {});
  const [host, port] = FIRESTORE_HOST.split(":");
  connectFirestoreEmulator(db, host, Number(port));
  return db;
}

/** A visitor who is not signed in. */
function visitorDb(): Firestore {
  const app = initializeApp(
    { projectId: PROJECT_ID, apiKey: "fake-api-key" },
    "visitor",
  );
  apps.push(app);
  return connectDb(app);
}

/** Admins are added in the Firebase console, so skip the rules here too. */
async function makeAdmin(uid: string) {
  const res = await fetch(
    `http://${FIRESTORE_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents/admins?documentId=${uid}`,
    {
      method: "POST",
      headers: {
        Authorization: "Bearer owner",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fields: {} }),
    },
  );
  if (!res.ok) throw new Error(`makeAdmin: HTTP ${res.status}`);
}

async function signUp(name: string): Promise<User> {
  const app = initializeApp(
    { projectId: PROJECT_ID, apiKey: "fake-api-key" },
    name,
  );
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${AUTH_HOST}`, { disableWarnings: true });
  const email = `${name}-${Date.now()}@example.test`;
  const { user } = await createUserWithEmailAndPassword(
    auth,
    email,
    "password-1234",
  );
  return { app, db: connectDb(app), uid: user.uid };
}

// ── Every query the app makes ───────────────────────────────────────────────
// `file` is where the query lives (relative to src/). Each entry must build
// the same collection + constraints as the app, run as the signed-in owner.

type QueryCase = {
  file: string;
  collection: string;
  build: (db: Firestore, uid: string) => Query;
};

const now = new Date();

const QUERIES: QueryCase[] = [
  {
    file: "components/elevationfinder/GpxUploader.tsx",
    collection: "gpx_uploads",
    build: (db, uid) =>
      query(
        collection(db, "gpx_uploads"),
        where("userId", "==", uid),
        where("fileHash", "==", "abc"),
        where("deleted", "==", false),
      ),
  },
  {
    file: "components/elevationfinder/GpxUploader.tsx",
    collection: "gpx_uploads",
    build: (db, uid) =>
      query(
        collection(db, "gpx_uploads"),
        where("userId", "==", uid),
        where("uploadedAt", ">=", now),
      ),
  },
  ...(
    ["user_fuel_plans", "user_training_plans", "user_pace_plans"] as const
  ).map((col) => ({
    file: {
      user_fuel_plans: "features/dashboard/hooks/useFuelPlans.ts",
      user_training_plans: "features/dashboard/hooks/useTrainingPlans.ts",
      user_pace_plans: "features/dashboard/hooks/usePacePlans.ts",
    }[col],
    collection: col,
    build: (db: Firestore, uid: string) =>
      query(
        collection(db, col),
        where("userId", "==", uid),
        orderBy("createdAt", "desc"),
      ),
  })),
  {
    file: "features/dashboard/hooks/useRoutes.ts",
    collection: "gpx_uploads",
    build: (db, uid) =>
      query(
        collection(db, "gpx_uploads"),
        where("userId", "==", uid),
        where("deleted", "==", false),
        orderBy("uploadedAt", "desc"),
      ),
  },
  {
    file: "features/dashboard/hooks/useRoutes.ts",
    collection: "user_bookmarks",
    build: (db, uid) =>
      query(
        collection(db, "user_bookmarks"),
        where("userId", "==", uid),
        where("type", "==", "preview_route"),
        orderBy("savedAt", "desc"),
      ),
  },
];

// Files whose queries this test runs by calling the app's own function,
// so a change to the function is tested without editing this file.
const CALLED_DIRECTLY = [
  "features/auth/deleteUserData.ts",
  "features/admin/fillRouteLinks.ts",
  "features/elevation/hooks/useRouteLoader.ts",
];

// ── Static guard: find every query(collection(db, ...)) in src ──────────────

const SRC = path.resolve(import.meta.dirname, "../src");

function querySitesInSrc(): { file: string; collection: string }[] {
  const files = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter(
    (f) =>
      /\.(ts|tsx)$/.test(f) &&
      !f.includes("__tests__") &&
      !/\.test\.tsx?$/.test(f),
  );
  const sites: { file: string; collection: string }[] = [];
  for (const file of files) {
    const text = readFileSync(path.join(SRC, file), "utf8");
    for (const m of text.matchAll(
      /\bquery\(\s*collection\(\s*\w+\s*,\s*([^)]+?)\s*\)/g,
    )) {
      const literal = m[1].match(/^["'`]([\w-]+)["'`]$/);
      sites.push({
        file: file.split(path.sep).join("/"),
        collection: literal ? literal[1] : `<${m[1]}>`,
      });
    }
  }
  return sites;
}

// ── Tests ────────────────────────────────────────────────────────────────────

// Static: needs no emulator (npx vitest run firestore-tests -t "covers").
describe("query coverage", () => {
  it("covers every query in src", () => {
    const sites = querySitesInSrc();
    expect(sites.length).toBeGreaterThan(5); // the scan itself still works

    const missing = sites
      .filter((s) => !CALLED_DIRECTLY.includes(s.file))
      .filter(
        (s) =>
          !QUERIES.some(
            (q) => q.file === s.file && q.collection === s.collection,
          ),
      )
      .map((s) => `${s.file} → ${s.collection}`);
    expect(
      missing,
      "Add these queries to QUERIES in firestore-tests/rules.test.ts",
    ).toEqual([]);

    const stale = QUERIES.filter(
      (q) =>
        !sites.some((s) => s.file === q.file && s.collection === q.collection),
    ).map((q) => `${q.file} → ${q.collection}`);
    expect(stale, "These QUERIES entries no longer exist in src").toEqual([]);
  });
});

let owner: User;
let stranger: User;

describe("against the emulator", () => {
  beforeAll(async () => {
    owner = await signUp("owner");
    stranger = await signUp("stranger");
  });

  afterAll(async () => {
    await Promise.all(apps.map((a) => deleteApp(a)));
  });

  describe("firestore.rules allow every query the app makes", () => {
    it.each(
      QUERIES.map((q, i) => [`${q.file} → ${q.collection} #${i}`, q] as const),
    )("%s", async (_name, q) => {
      await expect(
        getDocs(q.build(owner.db, owner.uid)),
      ).resolves.toBeDefined();
    });

    it("does not let a user list someone else's plans", async () => {
      const q = query(
        collection(stranger.db, "user_pace_plans"),
        where("userId", "==", owner.uid),
      );
      await expect(getDocs(q)).rejects.toMatchObject({
        code: "permission-denied",
      });
    });
  });

  // usePendingSave writes a guest's plan to an id minted before sign-in, with
  // no read first, and a retry writes the same id again.
  describe("pending guest saves", () => {
    it.each(["user_pace_plans", "user_fuel_plans"])(
      "lets the owner retry the same %s doc, and nobody else",
      async (col) => {
        const id = doc(collection(owner.db, col)).id;
        const write = (user: User) =>
          setDoc(doc(user.db, col, id), {
            userId: user.uid,
            createdAt: serverTimestamp(),
          });

        await expect(write(owner)).resolves.toBeUndefined();
        await expect(write(owner)).resolves.toBeUndefined();
        await expect(write(stranger)).rejects.toMatchObject({
          code: "permission-denied",
        });
      },
    );
  });

  // SavePreviewRouteButton looks up a bookmark that usually does not exist yet.
  it("an unsaved race bookmark reads as not saved, then opens once saved", async () => {
    const { db, uid } = owner;
    const ref = doc(db, "user_bookmarks", `${uid}__preview__boston`);
    await expect(getDoc(ref)).rejects.toMatchObject({ code: "permission-denied" });
    expect(await nullIfDenied(getDoc(ref))).toBeNull();
    await setDoc(ref, { userId: uid, type: "preview_route" });
    expect((await nullIfDenied(getDoc(ref)))?.exists()).toBe(true);
  });

  describe("who can open a route", () => {
    const DENIED = { code: "permission-denied" };
    const shared = { displayPoints: [], filename: "loop.gpx" };
    let visitor: Firestore;
    let admin: User;

    beforeAll(async () => {
      visitor = visitorDb();
      admin = await signUp("admin");
      await makeAdmin(admin.uid);

      const put = (id: string, data: object) =>
        setDoc(doc(owner.db, "gpx_uploads", id), {
          ...shared,
          userId: owner.uid,
          deleted: false,
          ...data,
        });
      await put("new111", { shortId: "new111" });
      await put("OldRandomDocId000001", { shortId: "old222" });
      await put("NoShortIdDocId000001", {});
      await put("some-race-marathon", {});
      await put("del333", { shortId: "del333", deleted: true });
      await put("OldDeletedDocId00001", { shortId: "del444", deleted: true });
      // Uploads made before the `deleted` field existed.
      await setDoc(doc(owner.db, "gpx_uploads", "NoDeletedField000001"), {
        ...shared,
        userId: owner.uid,
      });
    });

    it.each([
      ["a new link", "loop-new111", "new111"],
      ["a renamed link", "other-name-new111", "new111"],
      ["a raw doc id", "NoShortIdDocId000001", "NoShortIdDocId000001"],
      ["a renamed raw doc id", "x-NoShortIdDocId000001", "NoShortIdDocId000001"],
      ["no deleted field", "NoDeletedField000001", "NoDeletedField000001"],
      ["a doc id with hyphens", "some-race-marathon", "some-race-marathon"],
    ])("a visitor can open %s", async (_name, param, id) => {
      expect((await resolveRouteDoc(param, visitor))?.id).toBe(id);
    });

    it("older short links open again after an admin fills route_links", async () => {
      expect(await resolveRouteDoc("loop-old222", visitor)).toBeNull();
      await expect(fillRouteLinks(stranger.db)).rejects.toMatchObject(DENIED);

      // Small pages, so paging is exercised too.
      expect(await fillRouteLinks(admin.db, 2)).toBe(1);

      expect((await resolveRouteDoc("loop-old222", visitor))?.id).toBe(
        "OldRandomDocId000001",
      );
    });

    it("a deleted route is not found, for the owner's link too", async () => {
      for (const db of [visitor, stranger.db, owner.db]) {
        expect(await resolveRouteDoc("loop-del333", db)).toBeNull();
        expect(await resolveRouteDoc("loop-del444", db)).toBeNull();
        expect(await resolveRouteDoc("OldDeletedDocId00001", db)).toBeNull();
      }
      await expect(
        getDoc(doc(visitor, "gpx_uploads", "del333")),
      ).rejects.toMatchObject(DENIED);
    });

    it("a missing route reads as not found", async () => {
      expect(await resolveRouteDoc("loop-nope99", visitor)).toBeNull();
      expect(
        (await getDoc(doc(visitor, "gpx_uploads", "nope99"))).exists(),
      ).toBe(false);
    });

    it("deleting a route closes its link at once", async () => {
      const ref = doc(owner.db, "gpx_uploads", "gone55");
      await setDoc(ref, { ...shared, userId: owner.uid, deleted: false });
      expect(await resolveRouteDoc("loop-gone55", visitor)).not.toBeNull();
      await updateDoc(ref, { deleted: true, deletedAt: Date.now() });
      expect(await resolveRouteDoc("loop-gone55", visitor)).toBeNull();
    });

    it.each([
      "gpx_uploads",
      "route_links",
      "elevation_analysis_cache",
    ])("nobody but an admin can list %s", async (col) => {
      for (const db of [visitor, stranger.db]) {
        await expect(getDocs(collection(db, col))).rejects.toMatchObject(
          DENIED,
        );
        await expect(
          getDocs(query(collection(db, col), limit(1))),
        ).rejects.toMatchObject(DENIED);
      }
    });

    it("a visitor cannot look routes up by owner or short id", async () => {
      const uploads = collection(visitor, "gpx_uploads");
      for (const filter of [
        where("userId", "==", owner.uid),
        where("shortId", "==", "new111"),
      ]) {
        await expect(
          getDocs(query(uploads, filter, limit(1))),
        ).rejects.toMatchObject(DENIED);
      }
    });

    it("only an admin can write route_links", async () => {
      await expect(
        setDoc(doc(stranger.db, "route_links", "new111"), { docId: "x" }),
      ).rejects.toMatchObject(DENIED);
    });
  });

  describe("deleteUserData (Settings → Delete Account)", () => {
    // About one CI run in three, the gRPC stream from the emulator is misread
    // here ("RESOURCE_EXHAUSTED: Received message larger than max"), and the
    // client then waits before it reconnects. That is the test's connection,
    // not the rules, so each try starts over with a new user and client. A
    // rule that denies a step fails every try. The timeout stays under 10 s:
    // after that, the client answers reads from its cache.
    let attempt = 0;
    it("removes the user's data without any denied step", { retry: 3, timeout: 8_000 }, async () => {
      const { db, uid } = await signUp(`leaver${attempt++}`);
      for (const col of HARD_DELETE_COLLECTIONS) {
        await addDoc(collection(db, col), {
          userId: uid,
          createdAt: Date.now(),
          type: "preview_route",
        });
      }
      await setDoc(doc(db, "user_training_goals", uid), { userId: uid });
      const uploads = collection(db, "gpx_uploads");
      const upload = await addDoc(uploads, {
        userId: uid,
        deleted: false,
        storageRef: "gpx_files/ok.gpx",
      });
      const stuck = await addDoc(uploads, {
        userId: uid,
        deleted: false,
        storageRef: "gpx_files/stuck.gpx",
      });
      const deletedFiles: string[] = [];

      await expect(
        deleteUserData(db, uid, async (path) => {
          if (path.includes("stuck")) throw new Error("storage/unauthorized");
          deletedFiles.push(path);
        }),
      ).resolves.toBeUndefined();

      for (const col of HARD_DELETE_COLLECTIONS) {
        const left = await getDocs(
          query(collection(db, col), where("userId", "==", uid)),
        );
        expect(left.size, col).toBe(0);
      }
      expect((await getDoc(doc(db, "user_training_goals", uid))).exists()).toBe(
        false,
      );
      expect(deletedFiles).toEqual(["gpx_files/ok.gpx"]);
      expect((await getDoc(upload)).exists()).toBe(false);
      // Its file could not be removed: hidden, and still points at the file.
      expect((await getDoc(stuck)).data()).toMatchObject({
        deleted: true,
        storageRef: "gpx_files/stuck.gpx",
      });
    });
  });
});
