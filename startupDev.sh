#!/bin/bash
echo "Startup of admin app"
echo "Starting Express Server"
node backend/src/indexDev.js &
echo "Starting Angular Frontend Client"
cd admin-ang
ng build --prod
ng serve &
