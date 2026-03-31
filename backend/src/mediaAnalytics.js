// backend/src/mediaAnalytics.js
const express = require('express');
const router = express.Router();
const db = require('./dbconnect');

/*
  DigiClips — Media Insights API
  --------------------------------
  Works with the existing mysql (callback) pool.
  Aggregates analytics from:
  - dc.users (verified/blocked counts)
  - dc.demo_requests (status & monthly trends)
*/

router.get('/insights', (req, res) => {
  const pool = db.getPool();

  // Step 1. User stats
  const userStatsQuery = `
    SELECT
      SUM(CASE WHEN isVerified = 1 THEN 1 ELSE 0 END) AS verified,
      SUM(CASE WHEN isVerified = 0 THEN 1 ELSE 0 END) AS unverified,
      SUM(CASE WHEN blocked = 1 THEN 1 ELSE 0 END) AS blocked
    FROM dc.users;
  `;

  pool.query(userStatsQuery, (err, userStats) => {
    if (err) {
      console.error('Error fetching user stats:', err);
      return res.status(500).json({ error: 'Database query failed' });
    }

    // Step 2. Keywords by domain
    const keywordQuery = `
      SELECT 
        SUBSTRING_INDEX(email, '@', -1) AS term,
        COUNT(*) AS count
      FROM dc.demo_requests
      GROUP BY term
      ORDER BY count DESC
      LIMIT 10;
    `;

    pool.query(keywordQuery, (err, keywordRows) => {
      if (err) {
        console.error('Error fetching keyword data:', err);
        return res.status(500).json({ error: 'Database query failed' });
      }

      // Step 3. Growth trend by month
      const trendQuery = `
        SELECT 
          DATE_FORMAT(created_at, '%Y-%m') AS label,
          COUNT(*) AS mentions
        FROM dc.demo_requests
        GROUP BY label
        ORDER BY label;
      `;

      pool.query(trendQuery, (err, trendRows) => {
        if (err) {
          console.error('Error fetching trend data:', err);
          return res.status(500).json({ error: 'Database query failed' });
        }

        // Step 4. Breakdown by status
        const stationQuery = `
          SELECT 
            status AS station,
            COUNT(*) AS mentions
          FROM dc.demo_requests
          GROUP BY status
          ORDER BY mentions DESC;
        `;

        pool.query(stationQuery, (err, stationRows) => {
          if (err) {
            console.error('Error fetching station data:', err);
            return res.status(500).json({ error: 'Database query failed' });
          }

          // ✅ Build and send the final response
          const stats = userStats[0] || {};
          res.json({
            sentiment: {
              positive: stats.verified || 0,
              neutral: stats.unverified || 0,
              negative: stats.blocked || 0
            },
            keywords: keywordRows,
            trend: trendRows,
            stationBreakdown: stationRows
          });
        });
      });
    });
  });
});

module.exports = router;
