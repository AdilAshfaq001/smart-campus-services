const express = require('express');
const c = require('../controllers/requestController');

const router = express.Router();

router.get('/stats/unresolved', c.unresolvedByCategory); // must be before /:id
router.route('/').get(c.getRequests).post(c.createRequest);
router.route('/:id').get(c.getRequestById).put(c.updateRequest).delete(c.deleteRequest);

module.exports = router;
