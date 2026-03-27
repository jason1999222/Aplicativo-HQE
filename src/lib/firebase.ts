import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCtwToMIwiDvZid8sHUf_F64ZsdpRV1YZ0",
  authDomain: "hqe-sas.firebaseapp.com",
  projectId: "hqe-sas",
  storageBucket: "hqe-sas.firebasestorage.app",
  messagingSenderId: "372171165867",
  appId: "1:372171165867:web:4769068f61c28f5c3a67ee"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
