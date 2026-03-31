const express = require('express');
const db = require('./dbconnect.js');
const os = require('os');
const fs = require('fs');
const path = require('path');
const alerts = require('./alertCheck');
const emailService = require('./emailService');

function createRouter(monitoringMetrics) {
  const router = express.Router();

  // List of stored procedures for graph data
  const storedProcedures = [
    "FetchErrorFrequency",
    "FetchErrorYearFreq",
    "FetchAdapterError",
    "FetchffmpegErrorYearFreq",
    "FetchffmpegStationFrequency",
    "FetchffmpegFrequency",
    "FetchffmpegAdapterYearrFreq",
  ];

  console.log("Registering dashboard API endpoints:");
  
  // Register routes for each stored procedure
  storedProcedures.forEach(procedure => {
    const routePath = `/${procedure}`;
    console.log(`- ${routePath}`);
    
    router.get(routePath, (req, res, next) => {
      console.log(`[${new Date().toISOString()}] Executing stored procedure: ${procedure}`);
      
      const connection = db.getPool();
      
      connection.query(
        `CALL dc.${procedure}`,
        [], // Empty parameters array - we're not passing parameters
        (error, results) => {
          if (error) {
            console.error(`Error executing ${procedure}:`, error);
            res.status(500).json({ 
              status: 'error', 
              message: 'Database error occurred', 
              error: error.message
            });
          } else {
            console.log(`[${new Date().toISOString()}] ${procedure} executed successfully`);
            
            // Return just the first element of the results array
            // MySQL stored procedures return result sets in an array
            // The first element is typically the data we want
            if (Array.isArray(results) && results.length > 0) {
              res.status(200).json(results[0]);
            } else {
              console.warn(`[${new Date().toISOString()}] ${procedure} returned empty results`);
              res.status(200).json([]);
            }
          }
        }
      );
    });
  });

  // Route for machine status
  router.get("/GetMachineCheckInStatus", (req, res, next) => {
    console.log(`[${new Date().toISOString()}] Executing Fetch_TVMonitorStatus`);
    
    const connection = db.getPool();
    
    connection.query(
      "CALL dc.Fetch_TVMonitorStatus",
      [], // Empty parameters array
      (error, results) => {
        if (error) {
          console.error(`[${new Date().toISOString()}] Error executing Fetch_TVMonitorStatus:`, error);
          res.status(500).json({ 
            status: 'error', 
            message: 'Database error occurred', 
            error: error.message
          });
        } else {
          console.log(`[${new Date().toISOString()}] Fetch_TVMonitorStatus executed successfully`);
          
          if (Array.isArray(results) && results.length > 0) {
            res.status(200).json(results[0]);
          } else {
            console.warn(`[${new Date().toISOString()}] Fetch_TVMonitorStatus returned empty results`);
            res.status(200).json([]);
          }
        }
      }
    );
  });

  // Add status information endpoint
  router.get("/status", (req, res) => {
    res.status(200).json({ 
      status: 'success', 
      message: 'Dashboard API is working properly',
      timestamp: new Date().toISOString(),
      hostname: os.hostname()
    });
  });

  // Real backend monitoring endpoint (API process + DB connectivity + runtime metrics)
  router.get("/monitoring/health", (req, res) => {
    const startedAt = Date.now();
    const connection = db.getPool();

    connection.query("SELECT 1 AS ok", [], (error, results) => {
      const durationMs = Date.now() - startedAt;
      const dbOk = !error && Array.isArray(results) && results.length > 0 && results[0].ok === 1;

      const payload = {
        status: dbOk ? 'healthy' : 'degraded',
        api: {
          status: 'up',
          hostname: os.hostname(),
          uptimeSeconds: Math.floor(process.uptime()),
          pid: process.pid,
          nodeVersion: process.version,
          timestamp: new Date().toISOString()
        },
        database: {
          status: dbOk ? 'up' : 'down',
          responseTimeMs: durationMs,
          error: error ? error.message : null
        },
        memory: process.memoryUsage()
      };

      // Keep response shape stable for UI even when degraded.
      res.status(dbOk ? 200 : 503).json(payload);
    });
  });

  // Aggregated monitoring overview for the frontend "whole system" panel.
  router.get("/monitoring/overview", (req, res) => {
    const startedAt = Date.now();
    const connection = db.getPool();

    connection.query("SELECT 1 AS ok", [], (error, results) => {
      const dbResponseMs = Date.now() - startedAt;
      const dbOk = !error && Array.isArray(results) && results.length > 0 && results[0].ok === 1;
      const requests = monitoringMetrics?.getSnapshot
        ? monitoringMetrics.getSnapshot()
        : {
            startedAt: new Date().toISOString(),
            totalRequests: 0,
            totalErrors: 0,
            errorRate: 0,
            topSlowEndpoints: [],
            topErrorEndpoints: []
          };
      const alertStatus = alerts?.getStatus ? alerts.getStatus() : null;
      const emailStatus = emailService?.getRuntimeStatus ? emailService.getRuntimeStatus() : null;
      const uploadsPath = path.join(__dirname, '../uploads');

      let uploadsWritable = true;
      try {
        fs.accessSync(uploadsPath, fs.constants.W_OK);
      } catch {
        uploadsWritable = false;
      }

      const services = {
        api: { status: 'up' },
        database: {
          status: dbOk ? 'up' : 'down',
          responseTimeMs: dbResponseMs,
          error: error ? error.message : null
        },
        subscriberAlerts: {
          status: alertStatus?.lastError ? 'degraded' : 'up',
          running: !!alertStatus?.running,
          intervalMs: alertStatus?.intervalMs || null,
          lastRunAt: alertStatus?.lastRunAt || null,
          lastSuccessAt: alertStatus?.lastSuccessAt || null,
          lastError: alertStatus?.lastError || null
        },
        email: {
          status: emailStatus?.authConfigured ? 'configured' : 'not-configured',
          host: emailStatus?.host || null,
          usingEnvCredentials: !!emailStatus?.usingEnvCredentials
        },
        uploads: {
          status: uploadsWritable ? 'writable' : 'read-only',
          path: uploadsPath
        }
      };

      const highErrorRate = requests.errorRate >= 0.05;
      const overallStatus = !dbOk
        ? 'critical'
        : (services.subscriberAlerts.status !== 'up' || highErrorRate)
          ? 'degraded'
          : 'healthy';

      res.status(dbOk ? 200 : 503).json({
        overallStatus,
        generatedAt: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        services,
        requests
      });
    });
  });

  // Add a test endpoint to verify the router is working
  router.get("/test", (req, res) => {
    res.status(200).json({ 
      status: 'success', 
      message: 'Dashboard API is working properly',
      timestamp: new Date().toISOString(),
      hostname: os.hostname()
    });
  });

  return router;
}

module.exports = createRouter;
