// backend/src/userSearch.js
const express = require('express');
const router = express.Router();
const db = require('./dbconnect');

// =======================================================
//  Existing: search users, admins, demo requests
// =======================================================
router.get('/api/users/search', (req, res) => {
  const q = req.query.q ? `%${req.query.q}%` : '%';
  const pool = db.getPool();

  const sql = `
    SELECT email, firstName, lastName, role AS status, 'Admins' AS source
    FROM dc.Admins
    WHERE email LIKE ? OR firstName LIKE ? OR lastName LIKE ?

    UNION ALL

    SELECT email, firstName, lastName,
      CASE
        WHEN blocked = 1 THEN 'Blocked'
        WHEN isVerified = 1 THEN 'Verified'
        ELSE 'Not Verified'
      END AS status,
      'Users' AS source
    FROM dc.users
    WHERE email LIKE ? OR firstName LIKE ? OR lastName LIKE ?

    UNION ALL

    SELECT email, NULL AS firstName, NULL AS lastName,
      status AS status, 'Demo Requests' AS source
    FROM dc.demo_requests
    WHERE email LIKE ?

    ORDER BY email
    LIMIT 50;
  `;

  const params = [q, q, q, q, q, q, q];

  pool.query(sql, params, (err, results) => {
    if (err) {
      console.error(' Search query failed:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

// =======================================================
//  NEW: Return verified, unverified, and blocked users
// =======================================================
router.get('/filtered', async (req, res) => {
  const pool = db.getPool();

  try {
    // Unverified users (not blocked)
    const [unverifiedUsers] = await pool.promise().query(`
      SELECT email, firstName, lastName, isVerified, blocked AS isBlocked
      FROM dc.users
      WHERE isVerified = 0 AND blocked = 0
    `);

    // Verified users (not blocked)
    const [verifiedUsers] = await pool.promise().query(`
      SELECT email, firstName, lastName, isVerified, blocked AS isBlocked
      FROM dc.users
      WHERE isVerified = 1 AND blocked = 0
    `);

    // Blocked users ( main fix — using correct column)
    const [blockedUsers] = await pool.promise().query(`
      SELECT email, firstName, lastName, isVerified, blocked AS isBlocked
      FROM dc.users
      WHERE blocked = 1
    `);

    console.log(' Blocked users found:', blockedUsers.length);

    res.json({
      unverifiedUsers,
      verifiedUsers,
      blockedUsers
    });
  } catch (err) {
    console.error(' /filtered query failed:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
