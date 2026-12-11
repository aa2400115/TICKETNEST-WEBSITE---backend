const { db } = require('../db');

const createReservation = async (req, res) => {
    const ticketTypeId = Number(req.body.ticketTypeId);
    const quantity = Number(req.body.quantity);

    if (!ticketTypeId || !quantity) {
        return res.status(400).json({
            message: "Please choose a ticket type and quantity"
        });
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        return res.status(400).json({
            message: "Quantity must be a whole number between 1 and 10"
        });
    }

    try {
        const query = `SELECT t.EVENT_ID, t.PRICE, t.CAPACITY, t.SOLD, e.EVENT_DATE
            FROM TICKET_TYPES AS t
            INNER JOIN EVENTS AS e ON t.EVENT_ID = e.ID
            WHERE t.ID = ?`;
        const [tickets] = await db.query(query, [ticketTypeId]);

        if (tickets.length === 0) {
            return res.status(404).json({
                message: "Ticket type not found"
            });
        }

        const ticket = tickets[0];

        if (new Date(ticket.EVENT_DATE) < new Date()) {
            return res.status(400).json({
                message: "This event has already taken place"
            });
        }

        const seatsLeft = ticket.CAPACITY - ticket.SOLD;

        if (quantity > seatsLeft) {
            return res.status(409).json({
                message: "Only " + seatsLeft + " ticket(s) left"
            });
        }

        const newSold = ticket.SOLD + quantity;
        const totalPrice = Number(ticket.PRICE) * quantity;

        await db.query('UPDATE TICKET_TYPES SET SOLD = ? WHERE ID = ?', [newSold, ticketTypeId]);

        const insertQuery = `INSERT INTO RESERVATIONS (USER_ID, EVENT_ID, TICKET_TYPE_ID, QUANTITY, TOTAL_PRICE)
            VALUES (?, ?, ?, ?, ?)`;
        const [result] = await db.query(insertQuery, [req.user.id, ticket.EVENT_ID, ticketTypeId, quantity, totalPrice]);

        return res.status(201).json({
            message: "Reservation confirmed",
            data: {
                id: result.insertId,
                totalPrice: totalPrice
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const getMyReservations = async (req, res) => {
    try {
        const query = `SELECT
            r.ID AS id, r.QUANTITY AS quantity, r.TOTAL_PRICE AS totalPrice, r.STATUS AS status,
            e.TITLE AS title, e.VENUE AS venue, e.CITY AS city, e.EVENT_DATE AS eventDate,
            t.NAME AS ticketType
            FROM RESERVATIONS AS r
            INNER JOIN EVENTS AS e ON r.EVENT_ID = e.ID
            INNER JOIN TICKET_TYPES AS t ON r.TICKET_TYPE_ID = t.ID
            WHERE r.USER_ID = ?`;
        const [reservations] = await db.query(query, [req.user.id]);

        return res.status(200).json({
            status: "success",
            results: reservations.length,
            data: reservations
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const cancelReservation = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid reservation ID"
        });
    }

    try {
        const query = `SELECT r.USER_ID, r.TICKET_TYPE_ID, r.QUANTITY, r.STATUS, t.SOLD
            FROM RESERVATIONS AS r
            INNER JOIN TICKET_TYPES AS t ON r.TICKET_TYPE_ID = t.ID
            WHERE r.ID = ?`;
        const [reservations] = await db.query(query, [id]);

        if (reservations.length === 0 || reservations[0].USER_ID !== req.user.id) {
            return res.status(404).json({
                message: "Reservation not found"
            });
        }

        const reservation = reservations[0];

        if (reservation.STATUS === 'cancelled') {
            return res.status(400).json({
                message: "Reservation is already cancelled"
            });
        }

        const newSold = reservation.SOLD - reservation.QUANTITY;

        await db.query("UPDATE RESERVATIONS SET STATUS = 'cancelled' WHERE ID = ?", [id]);
        await db.query('UPDATE TICKET_TYPES SET SOLD = ? WHERE ID = ?', [newSold, reservation.TICKET_TYPE_ID]);

        return res.status(200).json({
            message: "Reservation cancelled"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const getAllReservations = async (req, res) => {
    try {
        const query = `SELECT
            r.ID AS id, r.QUANTITY AS quantity, r.TOTAL_PRICE AS totalPrice, r.STATUS AS status,
            e.TITLE AS title, t.NAME AS ticketType, u.USERNAME AS username
            FROM RESERVATIONS AS r
            INNER JOIN EVENTS AS e ON r.EVENT_ID = e.ID
            INNER JOIN TICKET_TYPES AS t ON r.TICKET_TYPE_ID = t.ID
            INNER JOIN USERS AS u ON r.USER_ID = u.ID`;
        const [reservations] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: reservations.length,
            data: reservations
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    createReservation,
    getMyReservations,
    cancelReservation,
    getAllReservations
};
