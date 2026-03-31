const mongoose = require('mongoose');

const ChargingStationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a station name'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    location: {
      latitude: {
        type: Number,
        required: [true, 'Please provide latitude'],
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90'],
      },
      longitude: {
        type: Number,
        required: [true, 'Please provide longitude'],
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180'],
      },
      address: {
        type: String,
        trim: true,
      },
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
    powerOutput: {
      type: Number,
      required: [true, 'Please provide power output in kW'],
      min: [0, 'Power output must be positive'],
    },
    connectorType: {
      type: String,
      required: [true, 'Please provide connector type'],
      enum: ['Type 1', 'Type 2', 'CCS', 'CHAdeMO', 'GB/T', 'Tesla'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for geospatial queries and filtering
ChargingStationSchema.index({ status: 1 });
ChargingStationSchema.index({ connectorType: 1 });
ChargingStationSchema.index({ powerOutput: 1 });

module.exports = mongoose.model('ChargingStation', ChargingStationSchema);
