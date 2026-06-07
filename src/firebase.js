import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyCDt715pgrspptV-Jr3HhmJ_iFgtiXHafw",
  authDomain: "ventorerp-65258.firebaseapp.com",
  projectId: "ventorerp-65258",
  storageBucket: "ventorerp-65258.firebasestorage.app",
  messagingSenderId: "168730115738",
  appId: "1:168730115738:web:4c1bef581e55ecb87b6923",
  measurementId: "G-J6MNEBJQNG"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
