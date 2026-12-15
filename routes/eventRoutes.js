const express = require('express');
const { requireRole } = require('../middleware/role');
const eventController = require('../controllers/eventController');

const router = express.Router();

router.use(requireRole('participant'));
router.get('/', eventController.listEvents);
router.get('/:eventId', eventController.eventDetails);
router.post('/:eventId/register', eventController.registerForEvent);

module.exports = router;
