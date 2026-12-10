const express = require('express');
const {
    createReservation,
    getMyReservations,
    cancelReservation,
    getAllReservations
} = require('../controllers/reservationController');

const { verifyToken, verifyAdmin } = require('../middlewares/authMiddlewares');

const reservationRouter = express.Router();

reservationRouter.post('/', verifyToken, createReservation);
reservationRouter.get('/me', verifyToken, getMyReservations);
reservationRouter.put('/:id/cancel', verifyToken, cancelReservation);
reservationRouter.get('/', verifyAdmin, getAllReservations);

module.exports = reservationRouter;
