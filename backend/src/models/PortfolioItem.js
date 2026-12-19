const { Schema, model } = require('mongoose');

const portfolioItemSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    url: { type: String, required: true, trim: true },
    kind: {
      type: String,
      enum: ['photo', 'video'],
      required: true,
    },
    pinned: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    caption: { type: String, trim: true, default: '' },
  },
  { collection: 'portfolio_items', timestamps: true },
);

portfolioItemSchema.virtual('id').get(function id() {
  return this._id.toString();
});

module.exports = model('PortfolioItem', portfolioItemSchema);
