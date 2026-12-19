const { Schema, model } = require('mongoose');

const calendarEventSchema = new Schema(
  {
    providerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    note: { type: String, default: '' },
  },
  { collection: 'calendar_events', timestamps: true },
);

calendarEventSchema.virtual('id').get(function id() {
  return this._id.toString();
});

calendarEventSchema.index({ providerId: 1, startsAt: 1 });

module.exports = model('CalendarEvent', calendarEventSchema);
