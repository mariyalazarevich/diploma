const { Schema, model } = require('mongoose');

const serviceSchema = new Schema(
  {
    providerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    details: { type: String, default: '' },
    duration: { type: String, trim: true, default: '' },
    departure: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    readiness: { type: String, trim: true, default: '' },
    resultFormat: { type: String, trim: true, default: '' },
    bookingTerms: { type: String, trim: true, default: '' },
    price: {
      amount: { type: Number, required: true, min: 0 },
      currency: { type: String, required: true, trim: true, default: 'USD' },
      label: { type: String, trim: true, default: '' },
    },
    photos: [
      {
        url: { type: String, required: true, trim: true },
        sortOrder: { type: Number, default: 0 },
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { collection: 'services', timestamps: true },
);

serviceSchema.virtual('id').get(function id() {
  return this._id.toString();
});

module.exports = model('Service', serviceSchema);
