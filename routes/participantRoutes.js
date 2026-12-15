const express = require('express');
const { requireRole } = require('../middleware/role');
const registrationController = require('../controllers/registrationController');

const router = express.Router();

router.use(requireRole('participant'));

router.get('/', registrationController.participantDashboard);
router.get('/registrations', registrationController.listParticipantRegistrations);
router.post('/registrations/:registrationId/cancel', registrationController.cancelParticipantRegistration);

module.exports = router;
