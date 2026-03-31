const express = require('express');
const { writeConfigFile } = require('../utils/configWriter');
const router = express.Router();


router.post('/email/config', async (req, res) => {
    try {
        const config = req.body;
        await writeConfigFile(config);

        res.status(200).json({ message: 'Configuration updated successfully.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update configuration.' });
    }
});

module.exports = router;