import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAjr3vc3F6lfId85l_uTaW04kXB10HZ0Po",
  authDomain: "ai-dog-nanny.firebaseapp.com",
  projectId: "ai-dog-nanny",
  storageBucket: "ai-dog-nanny.firebasestorage.app",
  messagingSenderId: "124308317316",
  appId: "1:124308317316:web:f4a26fb201eb26612e0ed1",
  measurementId: "G-NZJ55H8SSQ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export the services so we can use them in other files
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);