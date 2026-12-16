
const mongoose = require("mongoose");

const floodDataSchema = new mongoose.Schema(
  {
    region: {
      type: String,
      required: true,
      trim: true,
    },

    date: {
      type: Date,
      required: true,
    },

    precipitation: {
      type: Number,
      default: null,
    },

    temperature: {
      type: Number,
      default: null,
    },

    ndvi: {
      type: Number,
      default: null,
    },

    ndsi: {
      type: Number,
      default: null,
    },

    floodPct: {
      type: Number,
      default: null,
    },

    validFrac: {
      type: Number,
      default: null,
    },

     floodRiskTarget: { type: Number, default: null },

    source: {
      type: String,
      default: "GEE",
    },

    version: {
      type: String,
      default: "real-v1",
    },
  },

  {
    timestamps: true,
  }
);

// Prevent duplicate monthly records
floodDataSchema.index(
  { region: 1, date: 1, version: 1 },
  { unique: true }
);

module.exports = mongoose.model("FloodData", floodDataSchema);
