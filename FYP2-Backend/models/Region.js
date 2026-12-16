const mongoose = require('mongoose');

const regionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    province: { type: String, required: true, trim: true, default: 'Sindh' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Region', regionSchema);