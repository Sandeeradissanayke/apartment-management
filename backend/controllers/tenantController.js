
const Tenant = require('../models/Tenant');
const Apartment = require('../models/Apartment');
const mongoose = require('mongoose');

// Get all tenants
const getTenants = async (req, res) => {
  try {
    const tenants = await Tenant.find()
      .populate('apartment', 'apartmentNumber bedroomType');

    res.json(tenants);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add new tenant
const addTenant = async (req, res) => {
  try {
    const {
      fullName,
      phone,
      apartment,
      checkIn,
      checkOut,
      avatar
    } = req.body;

    if (!fullName || !phone || !apartment || !checkIn || !checkOut) {
      return res.status(400).json({
        message: 'Please provide all required tenant details'
      });
    }

    if (!mongoose.isValidObjectId(apartment)) {
      return res.status(400).json({
        message: 'Invalid apartment ID'
      });
    }

    const fromDate = new Date(checkIn);
    const toDate = new Date(checkOut);

    if (
      Number.isNaN(fromDate.getTime()) ||
      Number.isNaN(toDate.getTime()) ||
      fromDate >= toDate
    ) {
      return res.status(400).json({
        message: 'Please provide valid check-in and check-out dates'
      });
    }

    const apartmentData = await Apartment.findById(apartment);

    if (!apartmentData) {
      return res.status(404).json({
        message: 'Apartment not found'
      });
    }

    if (apartmentData.status === 'Booked') {
      return res.status(409).json({
        message: 'This apartment is already booked'
      });
    }

    const tenantId = `T${Date.now()}`;

    const tenant = await Tenant.create({
      tenantId,
      fullName,
      phone,
      apartment,
      checkIn: fromDate,
      checkOut: toDate,
      avatar: avatar || '',
      status: 'Active'
    });

    apartmentData.status = 'Booked';
    apartmentData.bookingFrom = fromDate;
    apartmentData.bookingTo = toDate;

    await apartmentData.save();

    const savedTenant = await Tenant.findById(tenant._id)
      .populate('apartment', 'apartmentNumber bedroomType');

    res.status(201).json(savedTenant);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get tenant by ID
const getTenantById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid tenant ID'
      });
    }

    const tenant = await Tenant.findById(req.params.id)
      .populate('apartment', 'apartmentNumber bedroomType');

    if (!tenant) {
      return res.status(404).json({
        message: 'Tenant not found'
      });
    }

    res.json(tenant);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update tenant
const updateTenant = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid tenant ID'
      });
    }

    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({
        message: 'Tenant not found'
      });
    }

    const { fullName, phone, checkIn, checkOut, status, avatar } = req.body;

    if (fullName !== undefined) tenant.fullName = fullName;
    if (phone !== undefined) tenant.phone = phone;
    if (avatar !== undefined) tenant.avatar = avatar;

    if (checkIn !== undefined) tenant.checkIn = new Date(checkIn);
    if (checkOut !== undefined) tenant.checkOut = new Date(checkOut);

    if (
      Number.isNaN(tenant.checkIn.getTime()) ||
      Number.isNaN(tenant.checkOut.getTime()) ||
      tenant.checkIn >= tenant.checkOut
    ) {
      return res.status(400).json({
        message: 'Invalid check-in or check-out dates'
      });
    }

    if (status !== undefined) {
      if (!['Active', 'Checked-out'].includes(status)) {
        return res.status(400).json({
          message: 'Invalid tenant status'
        });
      }

      tenant.status = status;
    }

    await tenant.save();

    const apartmentData = await Apartment.findById(tenant.apartment);

    if (apartmentData) {
      if (tenant.status === 'Checked-out') {
        apartmentData.status = 'Available';
        apartmentData.bookingFrom = null;
        apartmentData.bookingTo = null;
      } else {
        apartmentData.status = 'Booked';
        apartmentData.bookingFrom = tenant.checkIn;
        apartmentData.bookingTo = tenant.checkOut;
      }

      await apartmentData.save();
    }

    const updatedTenant = await Tenant.findById(tenant._id)
      .populate('apartment', 'apartmentNumber bedroomType');

    res.json(updatedTenant);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete tenant
const deleteTenant = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid tenant ID'
      });
    }

    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({
        message: 'Tenant not found'
      });
    }

    if (tenant.status === 'Active') {
      return res.status(409).json({
        message: 'Check out the tenant before deleting'
      });
    }

    await Tenant.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Tenant deleted successfully'
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getTenants,
  addTenant,
  getTenantById,
  updateTenant,
  deleteTenant
};
