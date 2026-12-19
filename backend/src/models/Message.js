const { Schema, model } = require('mongoose');

const messageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: { type: String, required: true },
    status: {
      type: String,
      enum: ['sent', 'delivered', 'read'],
      default: 'sent',
      required: true,
    },
  },
  { collection: 'messages', timestamps: true },
);

messageSchema.virtual('id').get(function id() {
  return this._id.toString();
});

messageSchema.index({ conversationId: 1, createdAt: 1 });

module.exports = model('Message', messageSchema);
