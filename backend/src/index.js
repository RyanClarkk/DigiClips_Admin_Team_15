const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const events = require('./events');
const uploadRoutes = require('./uploadRoutes');
const eventsDashboard = require('./eventsDashboard');
const alerts = require("./alertCheck");
const demoRequestsSetupService = require('./demoRequestsSetupService');
const configWriter = require('./emailConfigWriter');
const mediaAnalytics = require('./mediaAnalytics');
const monitoringMetrics = require('./monitoringMetrics');


const auth = require('./auth');

const port = process.env.PORT || 8080;


// Initialize Express app
const app = express();

// Enable CORS and JSON parsing middleware
//app.use(cors({ origin: 'http://localhost:4000' }));
app.use(cors({origin: ['http://localhost:4200', 'http://localhost:4000']}));

app.use(bodyParser.json());
app.use(monitoringMetrics.middleware);

// Static file serving for uploaded files
app.use(express.static('uploads'));

// Use other routes and middlewares
app.use(events());
app.use(eventsDashboard(monitoringMetrics));
app.use('/', auth());
app.use('/api', uploadRoutes); // Use upload routes
app.use(configWriter);
app.use('/api/media', mediaAnalytics);  // Media Analytcis

alerts.init();


// Set up demo requests table
demoRequestsSetupService.setupDemoRequestsTable()
  .then(() => {
    console.log('Demo requests table setup complete from Admin backend');
  })
  .catch(err => {
    console.error('Error setting up demo requests table from Admin:', err);
  });

// Start the server
app.listen(port, () => {
  console.log(`Express server listening on port ${port}`);
});
