
const express = require('express');
const router = express.Router();

const {
  getTenants,
  addTenant,
  getTenantById,
  updateTenant,
  deleteTenant
} = require('../controllers/tenantController');

router.get('/', getTenants);
router.post('/', addTenant);
router.get('/:id', getTenantById);
router.put('/:id', updateTenant);
router.delete('/:id', deleteTenant);

module.exports = router;
