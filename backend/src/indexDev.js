const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql');
const auth = require('./authMochup');
const events = require('./eventsMockup');
const alerts = require('./alertCheck');


const port = process.env.PORT || 8080;

const app = express()
  .use(cors())
  .use(bodyParser.json())
  .use(auth())
  .use(events())
  alerts.init()

app.listen(port, () => {
  console.log(`Express server listening on port ${port}`);
});
