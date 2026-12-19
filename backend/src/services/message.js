const Message = require('../models/Message');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, assertText, save } = require('./documents');
const { findConversation, assertParticipant } = require('./conversation');

const STATUSES = new Set(['sent', 'delivered', 'read']);

async function findMessage(id) {
  assertId(id, 'Сообщение не найдено');
  const message = await Message.findById(id);
  if (!message) throw new AuthError('Сообщение не найдено', 404);
  return message;
}

async function listMessages(actorId, query = {}) {
  if (!query.conversationId) throw new AuthError('Укажите диалог');
  const conversation = await findConversation(query.conversationId);
  assertParticipant(conversation, actorId);
  const messages = await Message.find({ conversationId: conversation.id }).sort({ createdAt: 1 });
  return messages.map(toData);
}

async function getMessage(actorId, id) {
  const message = await findMessage(id);
  const conversation = await findConversation(message.conversationId);
  assertParticipant(conversation, actorId);
  return toData(message);
}

async function createMessage(actorId, body = {}) {
  const conversation = await findConversation(body.conversationId);
  assertParticipant(conversation, actorId);
  const text = assertText(body.text, 'Введите сообщение');
  const message = new Message({
    conversationId: conversation.id,
    senderId: actorId,
    text,
    status: 'sent',
  });
  await save(message);

  const recipientId = conversation.participantIds.map(String).find((id) => !sameId(id, actorId));
  const unread = conversation.unread.get(recipientId) || 0;
  conversation.unread.set(recipientId, unread + 1);
  conversation.lastMessageText = text;
  conversation.lastMessageAt = message.createdAt;
  await save(conversation);

  return toData(message);
}

async function updateMessage(actorId, id, body = {}) {
  const message = await findMessage(id);
  const conversation = await findConversation(message.conversationId);
  assertParticipant(conversation, actorId);

  let changed = false;
  if (body.text !== undefined) {
    if (!sameId(message.senderId, actorId)) throw new AuthError('Недостаточно прав', 403);
    message.text = assertText(body.text, 'Введите сообщение');
    changed = true;
    const latest = await Message.findOne({ conversationId: conversation.id }).sort({ createdAt: -1 });
    if (latest && sameId(latest.id, message.id)) {
      conversation.lastMessageText = message.text;
      await save(conversation);
    }
  }
  if (body.status !== undefined) {
    if (!STATUSES.has(body.status)) throw new AuthError('Статус сообщения: sent, delivered или read');
    if (sameId(message.senderId, actorId) && body.status !== 'sent') {
      throw new AuthError('Статус сообщения меняет собеседник', 403);
    }
    message.status = body.status;
    changed = true;
  }
  if (!changed) throw new AuthError('Нет данных для обновления');

  await save(message);
  return toData(message);
}

async function deleteMessage(actorId, id) {
  const message = await findMessage(id);
  const conversation = await findConversation(message.conversationId);
  assertParticipant(conversation, actorId);
  if (!sameId(message.senderId, actorId)) throw new AuthError('Недостаточно прав', 403);

  await message.deleteOne();
  const latest = await Message.findOne({ conversationId: conversation.id }).sort({ createdAt: -1 });
  conversation.lastMessageText = latest ? latest.text : '';
  conversation.lastMessageAt = latest ? latest.createdAt : null;
  await save(conversation);
}

module.exports = {
  listMessages,
  getMessage,
  createMessage,
  updateMessage,
  deleteMessage,
};
