# Project Plan

## Project Overview

The Event Registration System is a server-rendered Express application for two roles:

- **Admin:** creates and manages events, reviews registration requests, and controls event cancellation.
- **Participant:** discovers events, submits registration requests, cancels registrations, and reviews a personal schedule.

The implementation will use CommonJS JavaScript, EJS, Mongoose, MongoDB Atlas, Bootstrap 5, and reusable custom CSS.

## Development Boundaries

The first release includes:

- Session-based authentication and role authorization.
- Participant registration and secure login.
- Admin event CRUD, cancellation, filtering, and capacity management.
- Participant event discovery, details, registration, and cancellation.
- Admin approval and rejection of pending registrations.
- Participant monthly calendar and registration history.
- Bcrypt password hashing for all account passwords.
- Persistent sessions through MongoDB.
- GitHub and Render deployment.

The first release excludes payments, email/SMS notifications, QR tickets, attendance tracking, recurring events, and external analytics.

## Application Architecture

Use a beginner-friendly MVC structure:

```text
config/
controllers/
middleware/
models/
routes/
services/
scripts/
views/
public/
docs/
design_references/
```

- **Models** define MongoDB structure and validation.
- **Routes** map URLs to controllers.
- **Controllers** coordinate validation, database operations, and EJS responses.
- **Middleware** handles authentication, role authorization, and errors.
- **Services** centralize event status and registration capacity logic.
- **Views** contain server-rendered EJS pages and reusable partials.
- Admin event cover images are uploaded as PNG, JPG, or WebP files (up to 5 MB) and stored under `public/uploads/events/`. Production deployment must use persistent storage or an external object-storage service.
- Participants can browse and request registration for events, review their registration history, and cancel eligible registrations. Admins can approve or reject pending requests.
- Production deployment requires a MongoDB URI, a strong session secret, a seeded admin account, and persistent or external storage for uploaded event images.

## Key Functional Workflows

### Registration

1. A participant opens an event.
2. The server verifies authentication, event availability, deadline, capacity, and duplicate registration.
3. The registration is created with the `pending` status.
4. An admin approves or rejects the request.
5. A participant may cancel pending or approved registrations before the event starts.

### Event Status

Event status is calculated at request time:

1. `Cancelled` when `isCancelled` is true.
2. `Upcoming` when the current time is before `startAt`.
3. `Ongoing` when the current time is between `startAt` and `endAt`.
4. `Completed` otherwise.

Automatic statuses are not stored separately in MongoDB.

### Capacity

Pending and approved registrations reserve capacity. Rejected and cancelled registrations do not. Capacity changes are validated against the number of currently reserved registrations.

## Proposed Project Structure

```text
event-registration-system/
  app.js
  bin/www
  config/database.js
  controllers/
    authController.js
    adminController.js
    eventController.js
    registrationController.js
  middleware/
    auth.js
    role.js
    errorHandler.js
  models/
    User.js
    Event.js
    Registration.js
  routes/
    authRoutes.js
    adminRoutes.js
    participantRoutes.js
    eventRoutes.js
  services/
    eventStatusService.js
    registrationService.js
  views/
    auth/
    admin/
    participant/
    events/
    errors/
    partials/
  public/
    css/styles.css
    js/calendar.js
    images/
  scripts/seedAdmin.js
  design_references/
  docs/
```
