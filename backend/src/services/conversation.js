const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, save, requireUser } = require('./documents');

function present(conversation) {
  const data = toData(conversation);
  delete data.pairKey;
  if (data.unread instanceof Map) data.unread = Object.fromEntries(data.unread);
  return data;
}

async function findConversation(id) {
  assertId(id, 'Диалог не найден');
  const conversation = await Conversation.findById(id);
  if (!conversation) throw new AuthError('Диалог не найден', 404);
  return conversation;
}

function assertParticipant(conversation, actorId) {
  const member = conversation.participantIds.some((id) => sameId(id, actorId));
  if (!member) throw new AuthError('Недостаточно прав', 403);
}

async function listConversations(actorId) {
  const conversations = await Conversation.find({ participantIds: actorId }).sort({ lastMessageAt: -1, createdAt: -1 });
  return conversations.map(present);
}

async function getConversation(actorId, id) {
  const conversation = await findConversation(id);
  assertParticipant(conversation, actorId);
  return present(conversation);
}

async function createConversation(actorId, body = {}) {
  await requireUser(actorId);
  const otherId = assertId(body.participantId, 'Пользователь не найден');
  if (sameId(actorId, otherId)) throw new AuthError('Нельзя открыть диалог с самим собой');
  await requireUser(otherId);

  const pairKey = [String(actorId), String(otherId)].sort().join(':');
  const existing = await Conversation.findOne({ pairKey });
  if (existing) return { conversation: present(existing), created: false };

  const conversation = new Conversation({
    participantIds: [actorId, otherId],
    pairKey,
    unread: { [actorId]: 0, [otherId]: 0 },
  });
  await save(conversation, 'Диалог уже есть');
  return { conversation: present(conversation), created: true };
}

async function updateConversation(actorId, id) {
  const conversation = await findConversation(id);
  assertParticipant(conversation, actorId);
  conversation.unread.set(String(actorId), 0);
  await Message.updateMany(
    { conversationId: conversation.id, senderId: { $ne: actorId }, status: { $ne: 'read' } },
    { $set: { status: 'read' } },
  );
  await save(conversation);
  return present(conversation);
}

async function deleteConversation(actorId, id) {
  const conversation = await findConversation(id);
  assertParticipant(conversation, actorId);
  await Message.deleteMany({ conversationId: conversation.id });
  await conversation.deleteOne();
}

module.exports = {
  listConversations,
  getConversation,
  createConversation,
  updateConversation,
  deleteConversation,
  findConversation,
  assertParticipant,
  present,
};
