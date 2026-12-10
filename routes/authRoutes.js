const express = require('express');
const {
    registerUser,
    loginUser,
    logoutUser,
    getMe
} = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddlewares');
const { authLimiter } = require('../middlewares/securityMiddlewares');

const authRouter = express.Router();

authRouter.post('/register', authLimiter, registerUser);

authRouter.post('/login', authLimiter, loginUser);

authRouter.post('/logout', logoutUser);

authRouter.get('/me', verifyToken, getMe);

module.exports = authRouter;
