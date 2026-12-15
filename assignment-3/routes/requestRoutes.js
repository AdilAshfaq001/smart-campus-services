const express = require('express');
const c = require('../controllers/requestController');
const { protect, authorize } = require('../middleware/auth');
const { validateCreateRequest, validateUpdateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect); // every route below needs a valid token

router.get('/', c.getRequests);                                                // student (own) + admin (all)
router.get('/:id', c.getRequest);                                              // student (own) + admin
router.post('/', authorize('student'), validateCreateRequest, c.createRequest); // student
router.put('/:id', authorize('admin'), validateUpdateRequest, c.updateRequest); // admin
router.delete('/:id', authorize('admin'), c.deleteRequest);                    // admin

module.exports = router;
