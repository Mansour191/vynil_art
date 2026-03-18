import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';

// إعدادات Firebase - استبدلها بمشروعك من console.firebase.google.com
const firebaseConfig = {
  apiKey: 'AIzaSyBp8hQqXxXxXxXxXxXxXxXxXxXxXxXxXx',
  authDomain: 'your-project.firebaseapp.com',
  projectId: 'your-project',
  storageBucket: 'your-project.appspot.com',
  messagingSenderId: '123456789',
  appId: '1:123456789:web:abc123def456',
};

// تهيئة Firebase
firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();

// مزودو تسجيل الدخول
const googleProvider = new firebase.auth.GoogleAuthProvider();
const facebookProvider = new firebase.auth.FacebookAuthProvider();
const microsoftProvider = new firebase.auth.OAuthProvider('microsoft.com');

export { auth, googleProvider, facebookProvider, microsoftProvider };
