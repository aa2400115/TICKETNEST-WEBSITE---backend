const express = require('express');
const {
    retrieveAllEvents,
    retrieveEventById,
    getLastViewedEvent,
    createEvent,
    addTicketType,
    deleteEvent,
    getEventReviews,
    addReview
} = require('../controllers/eventController');

const { verifyToken, verifyAdmin } = require('../middlewares/authMiddlewares');

const eventRouter = express.Router();

eventRouter.get('/', retrieveAllEvents);
eventRouter.get('/last-viewed', getLastViewedEvent);
eventRouter.get('/:id', retrieveEventById);
eventRouter.get('/:id/reviews', getEventReviews);
eventRouter.post('/:id/reviews', verifyToken, addReview);
eventRouter.post('/', verifyAdmin, createEvent);
eventRouter.post('/:id/tickets', verifyAdmin, addTicketType);
eventRouter.delete('/:id', verifyAdmin, deleteEvent);

module.exports = eventRouter;
