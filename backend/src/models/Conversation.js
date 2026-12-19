const { Schema, model } = require('mongoose');

const conversationSchema = new Schema(
  {
    participantIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      validate: {
        validator(value) {
          return value.length === 2;
        },
        message: 'В диалоге должно быть два участника',
      },
      required: true,
    },
    pairKey: { type: String, required: true, unique: true },
    lastMessageText: { type: String, default: '' },
    lastMessageAt: { type: Date, default: null },
    unread: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { collection: 'conversations', timestamps: true },
);

conversationSchema.pre('validate', function setPairKey() {
  if (Array.isArray(this.participantIds) && this.participantIds.length === 2) {
    this.pairKey = this.participantIds.map(String).sort().join(':');
  }
});

conversationSchema.virtual('id').get(function id() {
  return this._id.toString();
});

conversationSchema.index({ participantIds: 1, lastMessageAt: -1 });

module.exports = model('Conversation', conversationSchema);
