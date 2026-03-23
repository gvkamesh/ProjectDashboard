const admin = require('firebase-admin');

// Initialize Firebase Admin with Application Default Credentials
// In production (Cloud Functions), this auto-discovers credentials
// Locally, it uses the GOOGLE_APPLICATION_CREDENTIALS env var or emulator
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'portfolio-dashboard-9327e'
  });
}

async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name || decodedToken.email
    };
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}

module.exports = { authenticateToken };
