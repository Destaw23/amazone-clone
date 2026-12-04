const admin = require('firebase-admin');

const uid = process.argv[2];
const operation = process.argv[3] || 'grant';

if (!uid || !['grant', 'revoke'].includes(operation)) {
    console.error('Usage: node scripts/set-admin.js <firebase-auth-uid> [grant|revoke]');
    process.exit(1);
}

admin.initializeApp({
    credential: admin.credential.applicationDefault(),
});

const updateAdminClaim = async () => {
    const user = await admin.auth().getUser(uid);
    const claims = { ...user.customClaims };
    if (operation === 'grant') {
        claims.admin = true;
    } else {
        delete claims.admin;
    }

    await admin.auth().setCustomUserClaims(uid, claims);
    await admin.auth().revokeRefreshTokens(uid);
    console.log(`Administrator access ${operation === 'grant' ? 'granted to' : 'revoked for'} ${uid}.`);
    await admin.app().delete();
};

updateAdminClaim().catch(async (error) => {
    console.error('Unable to update administrator access:', error.message);
    await admin.app().delete();
    process.exitCode = 1;
});
