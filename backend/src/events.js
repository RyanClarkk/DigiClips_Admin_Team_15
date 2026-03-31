const express = require('express');
const db = require('./dbconnect.js');
const os = require('os');

function get_ping_command() {
  // Specifying cross platform options for ping with 1 packet and a timeout of 1 second
  if (os.platform() == 'win32') {
    return 'ping -n 1 -w 1';
  }
  else if (os.platform() == 'linux') {
    return 'ping -c 1 -W 1';
  }
  // Assumes mac. 
  return 'ping -c 1 -W 1000';
}

const ping_command = get_ping_command();

function get_config_file() {


}

// span child processes using this
var ping_process = require("child_process");

function createRouter() {
  const router = express.Router();

  // the routes are defined here
  router.post('/ping/', (req, res, next) => {
    let ip = req.body.ip;
    try {
      // This block calls "ping" in a subprocess
      // if no error is caught, this means the return code of this call was 0
      ping_process.execSync(`${ping_command} ${ip}`);
      res.json({ 'message': `Got response from ${ip}` });
    } catch (error) {
      // error caught, means subprocess returned a non-zero exit code. Assume ping failed
      res.json({ 'message': `Error: Host down` });
    }
  })

  router.post('/getconfig', (req, res, next) => {
    // if no error is caught, this means the return code of this call was 0
    let sql = `CALL Get_TV_config()`;

    var connection = db.getConnection();
    connection.query(sql,
      (error, results) => {
        if (error) {
          console.error(error);
        } else {
          console.log("here are the results: ", results);
          res.json(results);
        }
        connection.end(error => {
          if (error) { console.log(error.message) }
        });
      }
    )
  })

  //gives list of errors
  router.get('/error/recent', (req, res, next) => {
    var connection = db.getPool();
    console.log("recent");
    connection.query(
      '(SELECT * FROM dc.Errors ORDER BY Date_Time DESC LIMIT 30)'
      + 'UNION'
      + '(SELECT * FROM dc.InfoErrors ORDER BY Date_Time DESC LIMIT 30)',
      (error, results) => {
        if (error) {
          console.error(error);
          res.status(500).json({ status: 'error' });
        } else {
          res.status(200).json(results);
        }
      }
    )
  })

  //gives list of errors
  router.get('/mysql', (req, res, next) => {
    var connection = db.getPool();
    console.log("mysql");
    connection.query(
      'SELECT * FROM dc.Errors ORDER BY Date_Time DESC LIMIT 30',
      (error, results) => {
        if (error) {
          console.error(error);
          res.status(500).json({ status: 'error' });
        } else {
          res.status(200).json(results);
        }
      }
    )
  })

  //gets errors for a specific station
  router.post('/error/station', (req, res, next) => {
    var connection = db.getPool();
    console.log("station");
    console.log(req.body);
    connection.query(
      'SELECT * FROM dc.Errors WHERE Station=? ORDER BY Date_Time DESC LIMIT 30',
      [req.body.Station],
      (error, results) => {
        if (error) {
          console.error(error);
          res.status(500).json({ status: 'error' });
        } else {
          res.status(200).json(results);
        }
      }
    )
  })

  //gets errors for a specific error type
  router.post('/error/type', (req, res, next) => {
    console.log("type");
    console.log(req.body);
    var connection = db.getPool();
    connection.query(
      'SELECT * FROM dc.Errors WHERE Error_Str=? ORDER BY Date_Time DESC LIMIT 30',
      [req.body.Error_Str],
      (error, results) => {
        if (error) {
          console.error(error);
          res.status(500).json({ status: 'error' });
        } else {
          res.status(200).json(results);
        }
      }
    )
  })

  //gets errors for a specific hostname
  router.post('/error/hostname', (req, res, next) => {
    console.log("hostname");
    console.log(req.body);
    var connection = db.getPool();
    connection.query(
      'SELECT * FROM dc.Errors WHERE Host_Name=? ORDER BY Date_Time DESC LIMIT 30',
      [req.body.Host_Name],
      (error, results) => {
        if (error) {
          console.error(error);
          res.status(500).json({ status: 'error' });
        } else {
          res.status(200).json(results);
        }
      }
    )
  })

  return router;
}

module.exports = createRouter;
