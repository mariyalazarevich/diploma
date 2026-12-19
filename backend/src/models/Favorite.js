const { Schema, model } = require('mongoose');

const favoriteSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['user', 'service'],
      required: true,
    },
    targetId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
  },
  { collection: 'favorites', timestamps: true },
);

favoriteSchema.virtual('id').get(function id() {
  return this._id.toString();
});

favoriteSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });

module.exports = model('Favorite', favoriteSchema);
