
const fs = require('fs');
const path = require('path');
const pubsub = require('./pubSub.js');
const emails = require('../src/emailAlerts.js');
const db = require('../src/dbconnect.js');


const CONFIG_PATH = path.join(__dirname, '../configs/emailConfig.json');
let activeSubscriptions = [];

/**
 * Creates a subscriber callback for a specific event type and list of roles.
 * When the event is published, this callback fetches all users with those roles and sends them an email.
 */
function createSubscriber(eventType, rolesToNotify) {
    return async (eventData) => {
        try {
            
            for (role of rolesToNotify) {
                const usersEmail = await getUsersByRole(role);
                usersEmailToNotify.push(...usersEmail);
            }
            
            for (const userEmail of usersEmailToNotify) {
                await emails.send_email({
                    recipients: [userEmail],
                    subject: `Error ${eventData.Severity} on ${eventData.HostName}`,
                    body: eventData.Description
                });
            }
        } catch (err) {
            console.error(`[ERROR] sending alert emails for ${eventType}:`, err.message);
        }
    };
}



/**
 * Loads the config file and registers subscriber callbacks.
 */
async function loadConfigAndSubscribe() {
    try {
        // console.log('[SUBSCRIBER] Loading config file...');
        const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));

        // Unsubscribe all previous subscriptions
        
        activeSubscriptions = [];

        // Create subscribers for each event type
        Object.entries(config).forEach(([eventType, roles]) => {
            const callback = createSubscriber(eventType, roles);
            pubsub.subscribe(`event:${eventType}`, callback);
            activeSubscriptions.push(() => pubsub.unsubscribe(`event:${eventType}`, callback));
        });
    } catch (err) {
        console.error('[SUBSCRIBER] Failed to load config:', err.message);
    }
}



async function getUsersByRole(role) {

    return new Promise((resolve, reject) => {
        const pool = db.getPool();
        pool.query(
            `SELECT email FROM user_roles WHERE role = ?`, 
            [role], 
            (error, results) => {
                if (error) {
                    console.error("Database Query Failed:", error);
                    return reject([]);
                }
                resolve(results.map(row => row.email)); 
            }
        );
    });
}



/**
 * Watches the config file for changes and reloads subscriptions if updated.
 */
function watchConfigFile() {
    fs.watchFile(CONFIG_PATH, (curr, prev) => {
        loadConfigAndSubscribe();
    });
}

/**
 * Initializes subscribers at startup.
 */
function initSubscribers() {
    loadConfigAndSubscribe();
    watchConfigFile();
}

module.exports = { initSubscribers };
