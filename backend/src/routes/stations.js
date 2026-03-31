const express = require('express');
const router = express.Router();
const { body, validationResult, query } = require('express-validator');
const ChargingStation = require('../models/ChargingStation');
const { protect } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Stations
 *   description: Charging station management
 */

/**
 * @swagger
 * /api/stations:
 *   get:
 *     summary: Get all charging stations (with optional filters)
 *     tags: [Stations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Active, Inactive]
 *       - in: query
 *         name: connectorType
 *         schema:
 *           type: string
 *       - in: query
 *         name: minPower
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxPower
 *         schema:
 *           type: number
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of charging stations
 */
router.get('/', async (req, res) => {
  try {
    const { status, connectorType, minPower, maxPower, search } = req.query;

    const filter = {};

    if (status) filter.status = status;
    if (connectorType) filter.connectorType = connectorType;
    if (minPower || maxPower) {
      filter.powerOutput = {};
      if (minPower) filter.powerOutput.$gte = Number(minPower);
      if (maxPower) filter.powerOutput.$lte = Number(maxPower);
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } },
      ];
    }

    const stations = await ChargingStation.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: stations.length,
      data: stations,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /api/stations/{id}:
 *   get:
 *     summary: Get a single charging station
 *     tags: [Stations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Charging station details
 *       404:
 *         description: Station not found
 */
router.get('/:id', async (req, res) => {
  try {
    const station = await ChargingStation.findById(req.params.id).populate('createdBy', 'name email');
    if (!station) {
      return res.status(404).json({ success: false, message: 'Charging station not found' });
    }
    res.json({ success: true, data: station });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /api/stations:
 *   post:
 *     summary: Create a new charging station
 *     tags: [Stations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, location, powerOutput, connectorType]
 *             properties:
 *               name:
 *                 type: string
 *               location:
 *                 type: object
 *                 properties:
 *                   latitude:
 *                     type: number
 *                   longitude:
 *                     type: number
 *                   address:
 *                     type: string
 *               status:
 *                 type: string
 *                 enum: [Active, Inactive]
 *               powerOutput:
 *                 type: number
 *               connectorType:
 *                 type: string
 *                 enum: [Type 1, Type 2, CCS, CHAdeMO, GB/T, Tesla]
 *     responses:
 *       201:
 *         description: Station created successfully
 */
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Station name is required'),
    body('location.latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
    body('location.longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
    body('powerOutput').isFloat({ min: 0 }).withMessage('Power output must be a positive number'),
    body('connectorType')
      .isIn(['Type 1', 'Type 2', 'CCS', 'CHAdeMO', 'GB/T', 'Tesla'])
      .withMessage('Invalid connector type'),
    body('status').optional().isIn(['Active', 'Inactive']).withMessage('Status must be Active or Inactive'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const station = await ChargingStation.create({
        ...req.body,
        createdBy: req.user._id,
      });

      res.status(201).json({
        success: true,
        message: 'Charging station created successfully',
        data: station,
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

/**
 * @swagger
 * /api/stations/{id}:
 *   put:
 *     summary: Update a charging station
 *     tags: [Stations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Station updated successfully
 *       404:
 *         description: Station not found
 */
router.put('/:id', async (req, res) => {
  try {
    let station = await ChargingStation.findById(req.params.id);
    if (!station) {
      return res.status(404).json({ success: false, message: 'Charging station not found' });
    }

    station = await ChargingStation.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('createdBy', 'name email');

    res.json({
      success: true,
      message: 'Charging station updated successfully',
      data: station,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @swagger
 * /api/stations/{id}:
 *   delete:
 *     summary: Delete a charging station
 *     tags: [Stations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Station deleted successfully
 *       404:
 *         description: Station not found
 */
router.delete('/:id', async (req, res) => {
  try {
    const station = await ChargingStation.findById(req.params.id);
    if (!station) {
      return res.status(404).json({ success: false, message: 'Charging station not found' });
    }

    await station.deleteOne();

    res.json({
      success: true,
      message: 'Charging station deleted successfully',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
