const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    login: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    resetCodeHash: { type: String, select: false },
    resetCodeExpiresAt: { type: Date, select: false },
    refreshTokenHash: { type: String, select: false },
    role: {
      type: String,
      enum: ['client', 'photographer', 'videographer'],
      default: 'client',
      required: true,
    },
    profile: {
      displayName: { type: String, trim: true, default: '' },
      avatarUrl: { type: String, trim: true, default: '' },
      bio: { type: String, default: '' },
      phone: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: '' },
      languages: { type: [String], default: [] },
      categories: { type: [String], default: [] },
      readiness: { type: String, trim: true, default: '' },
      resultFormat: { type: String, trim: true, default: '' },
      bookingTerms: { type: String, trim: true, default: '' },
      ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
      reviewCount: { type: Number, default: 0, min: 0 },
    },
    settings: {
      theme: {
        type: String,
        enum: ['light', 'dark', 'system'],
        default: 'system',
      },
      fontSize: {
        type: String,
        enum: ['sm', 'md', 'lg'],
        default: 'md',
      },
    },
  },
  {
    collection: 'users',
  },
);

userSchema.virtual('id').get(function id() {
  return this._id.toString();
});

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    login: this.login,
    email: this.email,
    role: this.role,
    profile: {
      displayName: this.profile.displayName,
      avatarUrl: this.profile.avatarUrl,
      bio: this.profile.bio,
      phone: this.profile.phone,
      city: this.profile.city,
      country: this.profile.country,
      languages: this.profile.languages,
      categories: this.profile.categories,
      readiness: this.profile.readiness || '',
      resultFormat: this.profile.resultFormat || '',
      bookingTerms: this.profile.bookingTerms || '',
      ratingAvg: this.profile.ratingAvg,
      reviewCount: this.profile.reviewCount,
    },
    settings: {
      theme: this.settings.theme,
      fontSize: this.settings.fontSize,
    },
  };
};

module.exports = model('User', userSchema);
