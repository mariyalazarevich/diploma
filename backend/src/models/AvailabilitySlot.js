const { Schema, model } = require('mongoose');

const availabilitySlotSchema = new Schema(
  {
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
      index: true,
    },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ['open', 'booked'],
      default: 'open',
      required: true,
    },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
  },
  { collection: 'availability_slots', timestamps: true },
);

availabilitySlotSchema.virtual('id').get(function id() {
  return this._id.toString();
});

module.exports = model('AvailabilitySlot', availabilitySlotSchema);
