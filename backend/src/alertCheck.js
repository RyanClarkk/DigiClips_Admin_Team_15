const express = require('express');
const db = require('./dbconnect.js');
const pubsub = require('../utils/pubSub.js');
const subController = require('../utils/subscriberController.js');
const subscriberAlerts = require('./subscriberAlerts');

const schedulerStatus = {
    enabled: true,
    intervalMs: 60 * 1000,
    startedAt: new Date().toISOString(),
    running: false,
    checkCount: 0,
    processedEvents: 0,
    lastRunAt: null,
    lastSuccessAt: null,
    lastError: null
};

async function init() {
    // Load the config and subscribe to events
    await subController.initSubscribers();
    // Start checking for new errors
    await checkForNewErrors();
}

async function checkForNewErrors() {
    schedulerStatus.running = true;
    schedulerStatus.checkCount += 1;
    schedulerStatus.lastRunAt = new Date().toISOString();

    try {
        const errors = await getRecentErrors();
        schedulerStatus.processedEvents += errors.length;

        if (errors.length > 0) {
            for (const error of errors) {
                pubsub.publish(`event:${error.Severity}`, error);
                await subscriberAlerts.processEvent(error);
            }
        }
        schedulerStatus.lastSuccessAt = new Date().toISOString();
        schedulerStatus.lastError = null;
    } catch (error) {
        console.error("Error checking for new events:", error);
        schedulerStatus.lastError = error?.message || 'Unknown error while checking recent events.';
    } finally {
        schedulerStatus.running = false;
    }
}

// Run the check every 10 minutes
setInterval(checkForNewErrors, schedulerStatus.intervalMs);



// DB query to get recent errors. This query selects all errors from the last 10 minutes
async function getRecentErrors() {
  return new Promise((resolve, reject) => {
    const pool = db.getPool();

    const query = `
      SELECT Date_Time, Host_Name, NULL AS Module, Error_Str, LineNum, Severity
      FROM (
          SELECT Date_Time, Host_Name, NULL AS Module, Error_Str, LineNum, Severity
          FROM dc.Errors
          WHERE Date_Time >= NOW() - INTERVAL 10 MINUTE

          UNION ALL

          SELECT Date_Time, Host_Name, NULL AS Module, Error_Str, LineNum, Severity
          FROM dc.InfoErrors
          WHERE Date_Time >= NOW() - INTERVAL 10 MINUTE
      ) AS combined
      ORDER BY Date_Time DESC
    `;

    pool.query(query, (error, results) => {
      if (error) {
        console.error("Database Query Failed:", error);
        return reject([]);
      }
      resolve(results);
    });
  });
}


module.exports = { init };

module.exports.getStatus = function getStatus() {
  return { ...schedulerStatus };
};
