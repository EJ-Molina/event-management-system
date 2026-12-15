const express = require('express');
const { requireRole } = require('../middleware/role');
const { parseEventImageUpload } = require('../middleware/eventImageUpload');
const { validateCsrfToken } = require('../middleware/csrf');
const adminController = require('../controllers/adminController');
const registrationController = require('../controllers/registrationController');

const router = express.Router();

router.use(requireRole('admin'));

router.get('/', (req, res) => res.redirect('/admin/dashboard'));
router.get('/dashboard', adminController.dashboard);
router.get('/events', adminController.listEvents);
router.get('/events/new', adminController.newEventForm);
router.post('/events', parseEventImageUpload, validateCsrfToken, adminController.createEvent);
router.get('/events/:eventId/edit', adminController.editEventForm);
router.post('/events/:eventId/edit', parseEventImageUpload, validateCsrfToken, adminController.updateEvent);
router.post('/events/:eventId/cancel', adminController.cancelEvent);
router.post('/events/:eventId/delete', adminController.deleteEvent);
router.get('/events/:eventId/registrations', registrationController.listEventRegistrations);
router.post('/registrations/:registrationId/approve', (req, res, next) => (
  registrationController.reviewRegistration(req, res, next, 'approve')
));
router.post('/registrations/:registrationId/reject', (req, res, next) => (
  registrationController.reviewRegistration(req, res, next, 'reject')
));
router.get('/events/:eventId', adminController.eventDetails);

module.exports = router;
