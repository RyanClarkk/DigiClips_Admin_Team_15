"use strict";
const db = require('./dbconnect.js');
const fs = require('fs');
const path = require('path');

/**
 * Creates the demo_requests table in the database if it doesn't exist
 * @returns {Promise<boolean>} success status
 */
async function setupDemoRequestsTable() {
  return new Promise((resolve, reject) => {
    console.log('Setting up demo_requests table in Admin backend...');
    
    try {
      // Define the SQL to create the table (in case the file can't be found)
      const sql = `
        CREATE TABLE IF NOT EXISTS dc.demo_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          email VARCHAR(255) NOT NULL UNIQUE,
          ip_address VARCHAR(45) NOT NULL,
          status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );
      `;
      
      const connection = db.getPool();
      
      // Execute the SQL to create the table
      connection.query(sql, function(err, result) {
        if (err) {
          console.error('Error creating demo_requests table from Admin:', err);
          reject(err);
          return;
        }
        
        console.log('Demo requests table setup completed from Admin at ' + new Date().toISOString());
        resolve(true);
      });
    } catch (err) {
      console.error('Error in demo requests setup from Admin:', err);
      reject(err);
    }
  });
}

module.exports = {
  setupDemoRequestsTable
}; 