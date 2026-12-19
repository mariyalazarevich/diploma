require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { connectDb } = require('./db');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const serviceRoutes = require('./routes/service');
const portfolioItemRoutes = require('./routes/portfolioItem');
const availabilitySlotRoutes = require('./routes/availabilitySlot');
const orderRoutes = require('./routes/order');
const calendarEventRoutes = require('./routes/calendarEvent');
const conversationRoutes = require('./routes/conversation');
const messageRoutes = require('./routes/message');
const reviewRoutes = require('./routes/review');
const favoriteRoutes = require('./routes/favorite');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/services', serviceRoutes);
app.use('/portfolio-items', portfolioItemRoutes);
app.use('/availability-slots', availabilitySlotRoutes);
app.use('/orders', orderRoutes);
app.use('/calendar-events', calendarEventRoutes);
app.use('/conversations', conversationRoutes);
app.use('/messages', messageRoutes);
app.use('/reviews', reviewRoutes);
app.use('/favorites', favoriteRoutes);

app.use((error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  const message = status >= 500 && !error.status ? 'Внутренняя ошибка сервера' : error.message;
  res.status(status).json({ message });
});

const port = Number(process.env.PORT || 3000);

connectDb()
  .then(() => {
    app.listen(port, () => {
      console.log(`API http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
