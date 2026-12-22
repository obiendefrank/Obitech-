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

export function withTimeout(promise, ms, label) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error((label || 'Request') + ' timed out after ' + ms + 'ms'));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export function formatFirestoreActionError(err, fallback) {
  const code = err && err.code ? String(err.code) : '';
  const msg = err && err.message ? String(err.message) : '';
  if (code === 'permission-denied' || /permission[-_ ]denied|missing or insufficient permissions/i.test(msg)) {
    return 'Permission denied by Firestore rules. Sign in to Cloud Sync with your authorized Google team account and try again.';
  }
  if (code === 'resource-exhausted' || /quota/i.test(msg)) {
    return 'Cloud storage quota reached. Quotas reset daily at midnight Pacific Time, or review usage in Firebase Console.';
  }
  if (code === 'unavailable' || /offline|network|timed out/i.test(msg)) {
    return 'Unable to reach Firestore right now. Check your internet connection and try again.';
  }
  if (code === 'invalid-argument') {
    return 'Some certificate details were rejected by cloud validation. Check field lengths and try again.';
  }
  return fallback || 'Could not complete the cloud operation. Please try again.';
}

export async function initFirebase() {
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    const response = await withTimeout(fetch('/firebase-applet-config.json'), 5000, 'Firebase config');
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
        { experimentalAutoDetectLongPolling: true },
        cfg.firestoreDatabaseId || '(default)'
      );
    } catch {
      db = getFirestore(app, cfg.firestoreDatabaseId || '(default)');
    }

    const googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });

    // Non-blocking background connection probe (never stalls initial page queries in Chrome)
    setTimeout(() => {
      getDocFromServer(doc(db, 'test', 'connection')).catch((error) => {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.warn('Firestore SDK initializing over REST fallback when needed.');
        }
      });
    }, 0);

    return { app, auth, db, googleProvider, cfg };
  })().catch((err) => {
    cachedPromise = null;
    throw err;
  });
  return cachedPromise;
}

export function describeAuthError(err) {
  const code = err && err.code ? String(err.code) : '';
  switch (code) {
    case 'auth/network-request-failed':
      return 'Unable to reach Google Sign-In (network request failed). Check your internet connection, disable any ad/tracker blocker for googleapis.com, and try again.';
    case 'auth/popup-blocked':
      return 'The Google sign-in popup was blocked by your browser. Please allow popups for this site and click Connect Cloud Sync again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in popup was closed before completing. Click Connect Cloud Sync to try again.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return (
        'Domain "' +
        host +
        '" is not yet authorized for Google Sign-In. Add "' +
        host +
        '" in Firebase Console -> Authentication -> Settings -> Authorized domains, then try again.'
      );
    }
    default:
      return 'Google sign-in could not be completed. Please try again.';
  }
}

export async function connectGoogleAuth(prewarmed, options) {
  const ctx = prewarmed || (await initFirebase());
  const { auth, db, googleProvider } = ctx;
  const forcePopup = Boolean(options && options.forcePopup);

  if (auth.currentUser && !forcePopup) {
    return { ok: true, auth, db, user: auth.currentUser };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      code: 'auth/network-request-failed',
      message: 'Your browser is offline. Reconnect to the internet and try Google Sign-In again.'
    };
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return { ok: true, auth, db, user: cred && cred.user ? cred.user : auth.currentUser };
  } catch (firstErr) {
    if (firstErr && firstErr.code === 'auth/network-request-failed') {
      await new Promise((resolve) => setTimeout(resolve, 600));
      try {
        const retryCred = await signInWithPopup(auth, googleProvider);
        return { ok: true, auth, db, user: retryCred && retryCred.user ? retryCred.user : auth.currentUser };
      } catch (retryErr) {
        console.warn('Firebase Auth network retry failed:', retryErr && retryErr.code ? retryErr.code : retryErr);
        return {
          ok: false,
          code: (retryErr && retryErr.code) || 'auth/network-request-failed',
          message: describeAuthError(retryErr)
        };
      }
    }
    console.warn('Firebase Auth sign-in did not complete:', firstErr && firstErr.code ? firstErr.code : firstErr);
    return {
      ok: false,
      code: (firstErr && firstErr.code) || 'auth/unknown',
      message: describeAuthError(firstErr)
    };
  }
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
