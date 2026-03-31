const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '../configs/emailConfig.json');

function writeConfigFile(configData) {
    return new Promise((resolve, reject) => {
        const json = JSON.stringify(configData, null, 4);
        fs.writeFile(CONFIG_PATH, json, 'utf8', (err) => {
            if (err) {
                console.error('[ERROR] Failed to write config file:', err.message);
                return reject(err);
            }
            resolve();
        });
    });
}

module.exports = {
    writeConfigFile
};