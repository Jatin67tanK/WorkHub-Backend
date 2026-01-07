const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { searchPolicies, 
        getPolicyById, 
        getAllPolicy,
        addPolicy } = require('../controllers/policyController');
router.post('/', protect, authorize('Admin'), addPolicy);
router.get('/', protect, getAllPolicy);
router.get('/:id', protect, getPolicyById);
router.get('/search', protect, searchPolicies);

module.exports = router;