const { Schema, model } = require('mongoose');

const partySchema = new Schema(
  {
    displayName: { type: String, required: true, trim: true },
    avatarUrl: { type: String, trim: true, default: '' },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    providerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    client: { type: partySchema, required: true },
    provider: { type: partySchema, required: true },
    serviceTitle: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'done', 'cancelled'],
      default: 'pending',
      required: true,
    },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    location: { type: String, required: true, trim: true },
    price: {
      amount: { type: Number, required: true, min: 0 },
      currency: { type: String, required: true, trim: true, default: 'USD' },
    },
    note: { type: String, default: '' },
    delivery: {
      zip: {
        fileName: { type: String, trim: true, default: '' },
        url: { type: String, trim: true, default: '' },
        size: { type: Number, min: 0, default: 0 },
      },
      diskUrl: { type: String, trim: true, default: '' },
      diskLabel: { type: String, trim: true, default: '' },
    },
    reviewId: { type: Schema.Types.ObjectId, ref: 'Review', default: null },
  },
  { collection: 'orders', timestamps: true },
);

orderSchema.virtual('id').get(function id() {
  return this._id.toString();
});

orderSchema.index({ providerId: 1, startsAt: -1 });
orderSchema.index({ clientId: 1, startsAt: -1 });

module.exports = model('Order', orderSchema);
