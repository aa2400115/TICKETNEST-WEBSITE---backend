const { db } = require('../db');

const getDashboardStats = async (req, res) => {
    try {
        const [users] = await db.query('SELECT ID FROM USERS');
        const [events] = await db.query('SELECT ID FROM EVENTS');
        const [reservations] = await db.query(
            "SELECT QUANTITY, TOTAL_PRICE FROM RESERVATIONS WHERE STATUS = 'confirmed'"
        );

        let ticketsSold = 0;
        let revenue = 0;

        for (const reservation of reservations) {
            ticketsSold = ticketsSold + reservation.QUANTITY;
            revenue = revenue + Number(reservation.TOTAL_PRICE);
        }

        return res.status(200).json({
            data: {
                users: users.length,
                events: events.length,
                reservations: reservations.length,
                ticketsSold: ticketsSold,
                revenue: revenue
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

module.exports = {
    getDashboardStats
};
