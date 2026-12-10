const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');
const eventRouter = require('./routes/eventRoutes');
const reservationRouter = require('./routes/reservationRoutes');
const adminRouter = require('./routes/adminRoutes');
const preferenceRouter = require('./routes/preferenceRoutes');
const countdownRouter = require('./routes/countdownRoutes');
const { apiLimiter } = require('./middlewares/securityMiddlewares');

const app = express();

app.use(express.json());
app.use(cors({
  origin: 'http://127.0.0.1:5500',
  credentials: true
}));
app.use(cookieParser());
app.use(apiLimiter);

app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/events', eventRouter);
app.use('/reservations', reservationRouter);
app.use('/admin', adminRouter);
app.use('/preferences', preferenceRouter);
app.use('/countdown', countdownRouter);

module.exports = {
  app,
};
