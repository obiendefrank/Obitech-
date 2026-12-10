import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
  collection,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
});

let cachedPromise = null;

export async function initFirebase() {
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    const response = await fetch('/firebase-applet-config.json');
    if (!response.ok) {
      throw new Error('Failed to load /firebase-applet-config.json');
    }
    const cfg = await response.json();
    const app = getApps().length ? getApp() : initializeApp(cfg);
    const auth = getAuth(app);

    let db;
    try {
      db = initializeFirestore(
        app,
        { experimentalForceLongPolling: true },
        cfg.firestoreDatabaseId || '(default)'
      );
    } catch {
      db = getFirestore(app, cfg.firestoreDatabaseId || '(default)');
    }

    const googleProvider = new GoogleAuthProvider();

    // Non-blocking connection validation
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.warn('Firestore SDK initializing over REST fallback when needed.');
      }
    }

    return { app, auth, db, googleProvider, cfg };
  })();
  return cachedPromise;
}

async function commitContactMessageViaRest(cfg, docId, payload) {
  const projectId = cfg.projectId;
  const databaseId = cfg.firestoreDatabaseId || '(default)';
  const apiKey = cfg.apiKey;
  const docName = `projects/${projectId}/databases/${databaseId}/documents/contactMessages/${docId}`;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents:commit?key=${encodeURIComponent(apiKey)}`;

  const body = {
    writes: [
      {
        update: {
          name: docName,
          fields: {
            email: { stringValue: String(payload.email || '').slice(0, 150) },
            countryCode: { stringValue: String(payload.countryCode || '+254').slice(0, 16) },
            phone: { stringValue: String(payload.phone || '').slice(0, 30) },
            message: { stringValue: String(payload.message || '').slice(0, 2000) },
            status: { stringValue: 'new' }
          }
        },
        updateTransforms: [
          {
            fieldPath: 'createdAt',
            setToServerValue: 'REQUEST_TIME'
          }
        ],
        currentDocument: {
          exists: false
        }
      }
    ]
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Firestore REST commit failed (${resp.status}): ${errText}`);
  }
  return resp.json();
}

export async function saveContactMessage(prefix, payload) {
  const { db, cfg } = await initFirebase();
  const docId = makeValidDocId(prefix || 'msg');
  const cleanPayload = {
    email: String(payload.email || '').slice(0, 150),
    countryCode: String(payload.countryCode || '+254').slice(0, 16),
    phone: String(payload.phone || '').slice(0, 30),
    message: String(payload.message || '').slice(0, 2000),
    status: 'new'
  };

  try {
    await setDoc(doc(db, 'contactMessages', docId), {
      ...cleanPayload,
      createdAt: serverTimestamp()
    });
    return { id: docId, via: 'sdk' };
  } catch (sdkError) {
    console.warn('Firestore SDK write failed, falling back to REST commit:', sdkError);
    await commitContactMessageViaRest(cfg, docId, cleanPayload);
    return { id: docId, via: 'rest' };
  }
}

export function handleFirestoreError(error, operationType, path, authInstance) {
  const currentUser = authInstance ? authInstance.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser ? currentUser.uid : null,
      email: currentUser ? currentUser.email : null,
      emailVerified: currentUser ? currentUser.emailVerified : null,
      isAnonymous: currentUser ? currentUser.isAnonymous : null,
      tenantId: currentUser ? currentUser.tenantId : null,
      providerInfo: currentUser && currentUser.providerData
        ? currentUser.providerData.map((p) => ({
            providerId: p.providerId,
            email: p.email
          }))
        : []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function makeValidDocId(prefix) {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  doc,
  collection,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp
};
