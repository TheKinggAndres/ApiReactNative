import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
const firebaseConfig = {
apiKey: "AIzaSyAqL4GhvNc_k4r0RSQTdhh2ZVFnOZyIjWY",
  authDomain: "gotapi3corte.firebaseapp.com",
  projectId: "gotapi3corte",
  storageBucket: "gotapi3corte.firebasestorage.app",
  messagingSenderId: "824523646914",
  appId: "1:824523646914:web:165af68acc67493de5d85b"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
export { auth, db };