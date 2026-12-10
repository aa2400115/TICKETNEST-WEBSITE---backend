const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

const createUserTable = `CREATE TABLE IF NOT EXISTS USERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERNAME VARCHAR(255) NOT NULL,
        EMAIL VARCHAR(255) UNIQUE NOT NULL,
        PASSWORD VARCHAR(255) NOT NULL,
        ROLE ENUM('admin', 'user') NOT NULL DEFAULT 'user'
    );
`;

const createEventTable = `CREATE TABLE IF NOT EXISTS EVENTS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        TITLE VARCHAR(200) NOT NULL,
        DESCRIPTION TEXT NOT NULL,
        CATEGORY ENUM('concert', 'sports', 'theatre', 'comedy', 'festival') NOT NULL,
        VENUE VARCHAR(200) NOT NULL,
        CITY VARCHAR(100) NOT NULL,
        EVENT_DATE DATETIME NOT NULL,
        IMAGE_URL VARCHAR(500) NULL,
        SEAT_MAP_URL VARCHAR(500) NULL
)`;

const createTicketTypeTable = `CREATE TABLE IF NOT EXISTS TICKET_TYPES (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        EVENT_ID INT NOT NULL,
        NAME VARCHAR(100) NOT NULL,
        PRICE DECIMAL(10,2) NOT NULL,
        CAPACITY INT NOT NULL,
        SOLD INT NOT NULL DEFAULT 0,
        FOREIGN KEY (EVENT_ID) REFERENCES EVENTS(ID)
)`;

const createReservationTable = `CREATE TABLE IF NOT EXISTS RESERVATIONS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USER_ID INT NOT NULL,
        EVENT_ID INT NOT NULL,
        TICKET_TYPE_ID INT NOT NULL,
        QUANTITY INT NOT NULL CHECK (QUANTITY BETWEEN 1 AND 10),
        TOTAL_PRICE DECIMAL(10,2) NOT NULL,
        STATUS ENUM('confirmed', 'cancelled') NOT NULL DEFAULT 'confirmed',
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID),
        FOREIGN KEY (EVENT_ID) REFERENCES EVENTS(ID),
        FOREIGN KEY (TICKET_TYPE_ID) REFERENCES TICKET_TYPES(ID)
)`;

const createReviewTable = `CREATE TABLE IF NOT EXISTS REVIEWS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USER_ID INT NOT NULL,
        EVENT_ID INT NOT NULL,
        RATING INT NOT NULL CHECK (RATING BETWEEN 1 AND 5),
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID),
        FOREIGN KEY (EVENT_ID) REFERENCES EVENTS(ID),
        UNIQUE (USER_ID, EVENT_ID)
)`;

module.exports = {
    db,
    createUserTable,
    createEventTable,
    createTicketTypeTable,
    createReservationTable,
    createReviewTable
}
