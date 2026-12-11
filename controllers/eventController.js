const { db } = require('../db');

const retrieveAllEvents = async (req, res) => {
    const category = req.query.category;

    try {
        let query = `SELECT ID AS id, TITLE AS title, CATEGORY AS category, VENUE AS venue,
            CITY AS city, EVENT_DATE AS eventDate, IMAGE_URL AS imageUrl FROM EVENTS`;
        const params = [];

        if (category) {
            query += ' WHERE CATEGORY = ?';
            params.push(category);
        }

        const [events] = await db.query(query, params);
        const [tickets] = await db.query('SELECT EVENT_ID, PRICE, CAPACITY, SOLD FROM TICKET_TYPES');

        const upcoming = [];

        for (const event of events) {
            if (new Date(event.eventDate) < new Date()) {
                continue;
            }

            let minPrice = null;
            let seatsLeft = 0;

            for (const ticket of tickets) {
                if (ticket.EVENT_ID === event.id) {
                    if (minPrice === null || Number(ticket.PRICE) < minPrice) {
                        minPrice = Number(ticket.PRICE);
                    }
                    seatsLeft = seatsLeft + ticket.CAPACITY - ticket.SOLD;
                }
            }

            event.minPrice = minPrice;
            event.seatsLeft = seatsLeft;
            upcoming.push(event);
        }

        return res.status(200).json({
            status: "success",
            results: upcoming.length,
            data: upcoming
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error',
        });
    }
};

const retrieveEventById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid event ID"
        });
    }

    try {
        const query = `SELECT ID AS id, TITLE AS title, DESCRIPTION AS description, CATEGORY AS category,
            VENUE AS venue, CITY AS city, EVENT_DATE AS eventDate, IMAGE_URL AS imageUrl,
            SEAT_MAP_URL AS seatMapUrl FROM EVENTS WHERE ID = ?`;
        const [events] = await db.query(query, [id]);

        if (events.length === 0) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        const ticketQuery = `SELECT ID AS id, NAME AS name, PRICE AS price, CAPACITY AS capacity, SOLD AS sold
            FROM TICKET_TYPES WHERE EVENT_ID = ?`;
        const [tickets] = await db.query(ticketQuery, [id]);

        res.cookie('lastViewedEvent', String(id), {
            maxAge: 24 * 60 * 60 * 1000,
            httpOnly: true,
            secure: false,
            sameSite: 'lax'
        });

        const event = events[0];
        event.tickets = tickets;

        return res.status(200).json({
            data: event
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const getLastViewedEvent = async (req, res) => {
    const id = Number(req.cookies.lastViewedEvent);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "No valid last viewed event"
        });
    }

    try {
        const query = "SELECT ID AS id, TITLE AS title FROM EVENTS WHERE ID = ?";
        const [events] = await db.query(query, [id]);

        if (events.length === 0) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        return res.status(200).json({
            data: events[0]
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const createEvent = async (req, res) => {
    const { title, description, category, venue, city, eventDate, imageUrl, seatMapUrl } = req.body;

    if (!title || !description || !category || !venue || !city || !eventDate) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    const categories = ['concert', 'sports', 'theatre', 'comedy', 'festival'];

    if (!categories.includes(category)) {
        return res.status(400).json({
            message: "Invalid category"
        });
    }

    if (Number.isNaN(new Date(eventDate).getTime())) {
        return res.status(400).json({
            message: "Invalid event date"
        });
    }

    try {
        const query = `INSERT INTO EVENTS (TITLE, DESCRIPTION, CATEGORY, VENUE, CITY, EVENT_DATE, IMAGE_URL, SEAT_MAP_URL)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
        const [result] = await db.query(query, [
            title, description, category, venue, city, eventDate, imageUrl || null, seatMapUrl || null
        ]);

        return res.status(201).json({
            message: "Event created successfully",
            data: { id: result.insertId }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const addTicketType = async (req, res) => {
    const eventId = Number(req.params.id);
    const { name, price, capacity } = req.body;

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
        return res.status(400).json({
            message: "Invalid event ID"
        });
    }

    if (!name || !price || !capacity) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    if (Number.isNaN(Number(price)) || Number(price) <= 0) {
        return res.status(400).json({
            message: "Price must be more than 0"
        });
    }

    if (!Number.isInteger(Number(capacity)) || Number(capacity) < 1) {
        return res.status(400).json({
            message: "Number of seats must be a whole number of at least 1"
        });
    }

    try {
        const [events] = await db.query('SELECT ID FROM EVENTS WHERE ID = ?', [eventId]);

        if (events.length === 0) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        const query = 'INSERT INTO TICKET_TYPES (EVENT_ID, NAME, PRICE, CAPACITY) VALUES (?, ?, ?, ?)';
        await db.query(query, [eventId, name, price, capacity]);

        return res.status(201).json({
            message: "Ticket type added successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const deleteEvent = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid event ID"
        });
    }

    try {
        await db.query('DELETE FROM REVIEWS WHERE EVENT_ID = ?', [id]);
        await db.query('DELETE FROM RESERVATIONS WHERE EVENT_ID = ?', [id]);
        await db.query('DELETE FROM TICKET_TYPES WHERE EVENT_ID = ?', [id]);
        const [result] = await db.query('DELETE FROM EVENTS WHERE ID = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        return res.status(200).json({
            message: "Event deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const getEventReviews = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid event ID"
        });
    }

    try {
        const query = `SELECT
            r.RATING AS rating, u.USERNAME AS username
            FROM REVIEWS AS r
            INNER JOIN USERS AS u ON r.USER_ID = u.ID
            WHERE r.EVENT_ID = ?`;
        const [reviews] = await db.query(query, [id]);

        return res.status(200).json({
            data: reviews
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

const addReview = async (req, res) => {
    const eventId = Number(req.params.id);
    const rating = Number(req.body.rating);

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
        return res.status(400).json({
            message: "Invalid event ID"
        });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({
            message: "Rating must be from 1 to 5"
        });
    }

    try {
        const bookingQuery = "SELECT ID FROM RESERVATIONS WHERE USER_ID = ? AND EVENT_ID = ? AND STATUS = 'confirmed'";
        const [bookings] = await db.query(bookingQuery, [req.user.id, eventId]);

        if (bookings.length === 0) {
            return res.status(403).json({
                message: "You can only review events you have a reservation for"
            });
        }

        const [reviews] = await db.query(
            'SELECT ID FROM REVIEWS WHERE USER_ID = ? AND EVENT_ID = ?',
            [req.user.id, eventId]
        );

        if (reviews.length > 0) {
            await db.query('UPDATE REVIEWS SET RATING = ? WHERE ID = ?', [rating, reviews[0].ID]);
        } else {
            await db.query(
                'INSERT INTO REVIEWS (USER_ID, EVENT_ID, RATING) VALUES (?, ?, ?)',
                [req.user.id, eventId, rating]
            );
        }

        return res.status(201).json({
            message: "Review saved"
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

module.exports = {
    retrieveAllEvents,
    retrieveEventById,
    getLastViewedEvent,
    createEvent,
    addTicketType,
    deleteEvent,
    getEventReviews,
    addReview
};
