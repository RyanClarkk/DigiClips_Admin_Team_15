const express = require('express');

// An unchangeable object representing the three severities possible for an error to have; acts as an enum here. 
const severity = Object.freeze({ 
  HIGH : "HIGH",
  MEDIUM : "MEDIUM",
  LOW : "LOW"
}); 

function createRouter() {
  const router = express.Router();
  var data = [
    {
      Date_Time : "2020-05-31 13:28:34",
      Host_Name : "codentv4a",
      Station : "All",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.HIGH,
      LineNum: 1
    },{
      Date_Time : "2020-05-30 13:28:34",
      Host_Name : "codentv4a",
      Station : "All",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.HIGH,
      LineNum: 1
    },{
      Date_Time : "2020-05-30 13:28:35",
      Host_Name : "codentv4b",
      Station : "All",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.HIGH,
      LineNum: 1
    },{
      Date_Time : "2020-05-30 14:28:34",
      Host_Name : "codentv4b",
      Station : "All",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.HIGH,
      LineNum: 1
    },{
      Date_Time : "2020-05-27 13:28:34",
      Host_Name : "codentv4c",
      Station : "1",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.LOW,
      LineNum: 1
    },{
      Date_Time : "2020-05-26 13:28:34",
      Host_Name : "codentv4c",
      Station : "1",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.LOW,
      LineNum: 1
    },{
      Date_Time : "2020-05-25 13:28:34",
      Host_Name : "codentv4c",
      Station : "2",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.MEDIUM,
      LineNum: 1
    },{
      Date_Time : "2020-05-24 13:28:34",
      Host_Name : "codentv4d",
      Station : "1",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.MEDIUM,
      LineNum: 1
    },{
      Date_Time : "2020-05-23 13:28:34",
      Host_Name : "codentv4d",
      Station : "1",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.MEDIUM,
      LineNum: 1
    },{
      Date_Time : "2020-05-22 13:28:34",
      Host_Name : "codentv4d",
      Station : "2",
      Error_Str : "Warning: Archive Disk set to hold 40 days of videos",
      Severity : severity.LOW,
      LineNum: 1
    },{
      Date_Time : "2020-05-21 13:28:34",
      Host_Name : "codentv4d",
      Station : "2",
      Error_Str : "Warning: Archive Disk set to hold 50 days of videos",
      Severity : severity.LOW,
      LineNum: 1
    }
  ]
  // the routes are defined here
  router.get('/ping', (req, res, next) => {
    res.send({message:'Backend is running'})
  })

  router.get('/getconfig', (req, res, next) => {
    res.send({message:'Backend is running'})
  })

  //gives list of errors
  router.get('/error/recent', (req, res, next) => {
    console.log("responding to get to /error/recent")

    res.send(data)
  })

  //gets errors for a specific station
  router.post('/error/:station', (req, res, next) => {
    console.log("responding to get to /error/:station")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })

  //gets errors for a specific error type
  router.post('/error/:type', (req, res, next) => {
    console.log("responding to get to /error/:type")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })

  //gets errors for a specific hostname
  router.post('/error/:hostname', (req, res, next) => {
    console.log("responding to get to /error/:hostname")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })

  //gets machine stats
  router.get("/GetMachineCheckInStatus", (req, res, next) => {
    console.log("responding to get to /getMachineCheckInStatus")
    console.log("body of req is: "+ req.body)
    var ret = {};
    ret['machineStatus'] = machinedata;
    res.status(200).json(machinedata);
  })

  //gets errors for a specific hostname
  router.get("/FetchErrorFrequency", (req, res, next) => {
    console.log("responding to get to /FetchErrorFrequency")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })
  //gets errors for a specific hostname
  router.get("/FetchErrorYearFreq", (req, res, next) => {
    console.log("responding to get to /FetchErrorYearFreq")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })
  //gets errors for a specific hostname
  router.get("/FetchAdapterError", (req, res, next) => {
    console.log("responding to get to /FetchAdapterError")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })
  //gets errors for a specific hostname
  router.get("/FetchffmpegErrorYearFreq", (req, res, next) => {
    console.log("responding to get to /FetchffmpegErrorYearFreq")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })
  //gets errors for a specific hostname
  router.get("/FetchffmpegStationFrequency", (req, res, next) => {
    console.log("responding to get to /FetchffmpegStationFrequency")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })
  //gets errors for a specific hostname
  router.get("/FetchffmpegFrequency", (req, res, next) => {
    console.log("responding to get to /error/:hostname")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })
  //gets errors for a specific hostname
  router.get("/FetchffmpegAdapterYearrFreq", (req, res, next) => {
    console.log("responding to get to /error/:hostname")
    console.log("body of req is: "+ req.body)
    res.send(data)
  })

  

  return router;
}

module.exports = createRouter;


