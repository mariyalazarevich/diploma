const mongoose = require('mongoose');
const Order = require('../models/Order');
const Review = require('../models/Review');
const User = require('../models/User');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, assertText, save, requireUser } = require('./documents');

async function findReview(id) {
  assertId(id, 'Отзыв не найден');
  const review = await Review.findById(id);
  if (!review) throw new AuthError('Отзыв не найден', 404);
  return review;
}

function assertRating(value) {
  const rating = Number(value);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AuthError('Оценка от 1 до 5');
  }
  return rating;
}

async function refreshRating(providerId) {
  const stats = await Review.aggregate([
    { $match: { providerId: new mongoose.Types.ObjectId(String(providerId)) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const ratingAvg = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
  const reviewCount = stats[0] ? stats[0].count : 0;
  await User.updateOne({ _id: providerId }, { $set: { 'profile.ratingAvg': ratingAvg, 'profile.reviewCount': reviewCount } });
}

async function listReviews(query = {}) {
  const filter = {};
  if (query.providerId) filter.providerId = assertId(query.providerId, 'Исполнитель не найден');
  if (query.authorId) filter.authorId = assertId(query.authorId, 'Пользователь не найден');
  if (query.serviceId) filter.serviceId = assertId(query.serviceId, 'Услуга не найдена');
  const reviews = await Review.find(filter).sort({ createdAt: -1 });
  return reviews.map(toData);
}

async function getReview(id) {
  return toData(await findReview(id));
}

async function createReview(actorId, body = {}) {
  const author = await requireUser(actorId);
  assertId(body.orderId, 'Заказ не найден');
  const order = await Order.findById(body.orderId);
  if (!order) throw new AuthError('Заказ не найден', 404);
  if (!sameId(order.clientId, actorId)) throw new AuthError('Отзыв оставляет заказчик', 403);
  if (order.status !== 'done') throw new AuthError('Отзыв можно оставить после завершения заказа', 400);
  if (order.reviewId) throw new AuthError('Отзыв по этому заказу уже есть', 409);

  const review = new Review({
    authorId: actorId,
    providerId: order.providerId,
    orderId: order.id,
    serviceId: order.serviceId,
    serviceTitle: order.serviceTitle,
    authorName: order.client.displayName || author.profile?.displayName || author.login,
    rating: assertRating(body.rating),
    text: assertText(body.text, 'Напишите отзыв'),
  });
  await save(review, 'Отзыв по этому заказу уже есть');
  order.reviewId = review.id;
  await save(order);
  await refreshRating(order.providerId);
  return toData(review);
}

async function updateReview(actorId, id, body = {}) {
  const review = await findReview(id);
  if (!sameId(review.authorId, actorId)) throw new AuthError('Недостаточно прав', 403);

  let changed = false;
  if (body.rating !== undefined) {
    review.rating = assertRating(body.rating);
    changed = true;
  }
  if (body.text !== undefined) {
    review.text = assertText(body.text, 'Напишите отзыв');
    changed = true;
  }
  if (!changed) throw new AuthError('Нет данных для обновления');

  await save(review);
  await refreshRating(review.providerId);
  return toData(review);
}

async function deleteReview(actorId, id) {
  const review = await findReview(id);
  if (!sameId(review.authorId, actorId)) throw new AuthError('Недостаточно прав', 403);
  await Order.updateOne({ _id: review.orderId }, { $set: { reviewId: null } });
  const providerId = review.providerId;
  await review.deleteOne();
  await refreshRating(providerId);
}

module.exports = {
  listReviews,
  getReview,
  createReview,
  updateReview,
  deleteReview,
};
