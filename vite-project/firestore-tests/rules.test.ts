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
  where,
  type Firestore,
  type Query,
} from "firebase/firestore";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  deleteUserData,
  HARD_DELETE_COLLECTIONS,
} from "../src/features/auth/deleteUserData";

const PROJECT_ID = "demo-trainpace";
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";

type User = { app: FirebaseApp; db: Firestore; uid: string };
const apps: FirebaseApp[] = [];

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
  const db = initializeFirestore(app, {});
  const [host, port] = FIRESTORE_HOST.split(":");
  connectFirestoreEmulator(db, host, Number(port));
  return { app, db, uid: user.uid };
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
  {
    file: "features/elevation/hooks/useRouteLoader.ts",
    collection: "gpx_uploads",
    build: (db) =>
      query(
        collection(db, "gpx_uploads"),
        where("shortId", "==", "abc123"),
        limit(1),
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
const CALLED_DIRECTLY = ["features/auth/deleteUserData.ts"];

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

  describe("deleteUserData (Settings → Delete Account)", () => {
    it("removes the user's data without any denied step", async () => {
      const { db, uid } = owner;
      for (const col of HARD_DELETE_COLLECTIONS) {
        await addDoc(collection(db, col), {
          userId: uid,
          createdAt: Date.now(),
          type: "preview_route",
        });
      }
      await setDoc(doc(db, "user_training_goals", uid), { userId: uid });
      const upload = await addDoc(collection(db, "gpx_uploads"), {
        userId: uid,
        deleted: false,
      });

      await expect(deleteUserData(db, uid)).resolves.toBeUndefined();

      for (const col of HARD_DELETE_COLLECTIONS) {
        const left = await getDocs(
          query(collection(db, col), where("userId", "==", uid)),
        );
        expect(left.size, col).toBe(0);
      }
      expect((await getDoc(doc(db, "user_training_goals", uid))).exists()).toBe(
        false,
      );
      expect((await getDoc(upload)).data()).toMatchObject({ deleted: true });
    });
  });
});
