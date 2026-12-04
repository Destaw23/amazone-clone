import firebase from "firebase";
const firebaseConfig = {
    apiKey: "AIzaSyCwJy_npS3BPUsgEuuR9sx-2TxSteLhJkA",
    authDomain: "clone-cee90.firebaseapp.com",
    projectId: "clone-cee90",
    storageBucket: "clone-cee90.firebasestorage.app",
    messagingSenderId: "355938559935",
    appId: "1:355938559935:web:135cfa7e1a0189b86ce30a"
};
const firebaseApp = firebase.initializeApp(firebaseConfig);
const db = firebaseApp.firestore();
const auth = firebase.auth();
export { db, auth };