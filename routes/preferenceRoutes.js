const express = require('express');
const {
    getPreferences,
    savePreferences
} = require('../controllers/preferenceController');

const preferenceRouter = express.Router();

preferenceRouter.get('/', getPreferences);
preferenceRouter.post('/', savePreferences);

module.exports = preferenceRouter;
