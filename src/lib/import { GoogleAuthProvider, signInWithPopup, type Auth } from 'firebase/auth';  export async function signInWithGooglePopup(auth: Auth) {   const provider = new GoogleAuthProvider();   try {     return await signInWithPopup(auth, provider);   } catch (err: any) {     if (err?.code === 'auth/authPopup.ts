import { GoogleAuthProvider, await signInWithGooglePopup(auth);, type Auth } from 'firebase/auth';

export async function signInWithGooglePopup(auth: Auth) {
  const provider = new GoogleAuthProvider();
  try {
    return await signInWithPopup(auth, provider);
  } catch (err: any) {
    if (err?.code === 'auth/popup-closed-by-user') {
      return null;
    }
    throw err;
  }
}
