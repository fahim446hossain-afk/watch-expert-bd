import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCOZXLKLcY20pkrL1xVzHGpZlVAMGCXNxM",
  authDomain: "watch-expert-bd-1.firebaseapp.com",
  projectId: "watch-expert-bd-1",
  storageBucket: "watch-expert-bd-1.firebasestorage.app",
  messagingSenderId: "325423914101",
  appId: "1:325423914101:web:e4e6a3476913fdb9f8ec3c"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);