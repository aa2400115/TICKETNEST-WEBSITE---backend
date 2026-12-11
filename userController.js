const { db } = require('../db');
const bcrypt = require('bcrypt');
const {
    validateEmail,
    validatePassword
} = require('../utils/validators');

const retrieveAllUsers = async (req, res) => {
    try {
        const query = "SELECT ID AS id, USERNAME AS username, EMAIL AS email, ROLE AS role FROM USERS";
        const [users] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: users.length,
            data: users
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

const createUser = async (req, res) => {
    const { username, email, password, role } = req.body;

    if (!username || !email || !password || !role) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    const query = `INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE)
    VALUES(?, ?, ?, ?)
    `;

    const emailError = validateEmail(email);
    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    if (role !== 'admin' && role !== 'user') {
        return res.status(400).json({
            message: "Role must be admin or user"
        });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 12);

        const [result] = await db.query(query, [username, email, hashedPassword, role]);

        return res.status(201).json({
            message: "User created successfully",
            data: { id: result.insertId }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    }
};

const retrieveUserById = async (req, res) => {
    const id = Number(req.params.id);
    const query = "SELECT ID AS id, USERNAME AS username, EMAIL AS email, ROLE AS role FROM USERS WHERE ID = ?";

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    try {
        const [users] = await db.query(query, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            status: "success",
            data: users[0]
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

const updateUserById = async (req, res) => {
    const id = Number(req.params.id);
    const { username, email, role } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    if (!username && !email && !role) {
        return res.status(400).json({
            message: "Please provide at least one field to update."
        });
    }

    if (email && validateEmail(email)) {
        return res.status(400).json({
            message: validateEmail(email)
        });
    }

    if (role && role !== 'admin' && role !== 'user') {
        return res.status(400).json({
            message: "Role must be admin or user"
        });
    }

    try {
        const [users] = await db.query('SELECT * FROM USERS WHERE ID = ?', [id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const updatedUsername = username || users[0].USERNAME;
        const updatedEmail = email || users[0].EMAIL;
        const updatedRole = role || users[0].ROLE;

        const query = 'UPDATE USERS SET USERNAME = ?, EMAIL = ?, ROLE = ? WHERE ID = ?';
        await db.query(query, [updatedUsername, updatedEmail, updatedRole, id]);

        return res.status(200).json({
            message: "User updated successfully"
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        return res.status(500).json({
            message: "Database error",
        });
    }
};

const deleteUserById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    try {
        const query = `SELECT r.TICKET_TYPE_ID, r.QUANTITY, t.SOLD
            FROM RESERVATIONS AS r
            INNER JOIN TICKET_TYPES AS t ON r.TICKET_TYPE_ID = t.ID
            WHERE r.USER_ID = ? AND r.STATUS = 'confirmed'`;
        const [reservations] = await db.query(query, [id]);

        for (const reservation of reservations) {
            const newSold = reservation.SOLD - reservation.QUANTITY;
            await db.query('UPDATE TICKET_TYPES SET SOLD = ? WHERE ID = ?', [newSold, reservation.TICKET_TYPE_ID]);
        }

        await db.query('DELETE FROM REVIEWS WHERE USER_ID = ?', [id]);
        await db.query('DELETE FROM RESERVATIONS WHERE USER_ID = ?', [id]);
        const [result] = await db.query('DELETE FROM USERS WHERE ID = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "User deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

module.exports = {
    retrieveAllUsers,
    createUser,
    retrieveUserById,
    updateUserById,
    deleteUserById
};
