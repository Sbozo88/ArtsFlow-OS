const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
const app = initializeApp({ projectId: "artflow-os" });
const db = getFirestore(app);

async function run() {
  const users = await db.collection('users').where('platformRole', '==', 'super_admin').get();
  if (users.empty) {
    console.log("No super admin found!");
  } else {
    users.forEach(doc => {
      console.log(`FOUNDER_UID=${doc.id}`);
      console.log(`FOUNDER_EMAIL=${doc.data().email}`);
    });
  }
}
run();
