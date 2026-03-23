const express = require('express');
const router = express.Router();

// With Firebase Auth, login/register is handled entirely client-side.
// These endpoints are kept as health checks.

// GET /api/auth/status  – verify the server is up
router.get('/status', (req, res) => {
  res.json({ status: 'ok', auth: 'firebase' });
});

module.exports = router;
