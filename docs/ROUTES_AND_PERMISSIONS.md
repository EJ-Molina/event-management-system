# Routes and Permissions

## Public Routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/` | Redirect to login or the role-specific home page |
| `GET` | `/auth/register` | Participant registration form |
| `POST` | `/auth/register` | Create a participant account |
| `GET` | `/auth/login` | Login form |
| `POST` | `/auth/login` | Authenticate the account |
| `POST` | `/auth/logout` | Destroy the session |

Public registration cannot create an admin account.

## Authenticated Participant Routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/participant` | Participant dashboard with monthly calendar and upcoming registrations |
| `GET` | `/events` | Browse events |
| `GET` | `/events/:eventId` | View event details |
| `POST` | `/events/:eventId/register` | Create a pending registration |
| `GET` | `/participant/registrations` | View registration history |
| `POST` | `/participant/registrations/:registrationId/cancel` | Cancel owned pending or approved registration |

Participant controllers must verify registration ownership. A participant cannot approve or reject a request or modify another participant's record.

## Admin Routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/admin/dashboard` | Event and registration summary |
| `GET` | `/admin/events` | Filter and search events |
| `GET` | `/admin/events/new` | Event creation form |
| `POST` | `/admin/events` | Create an event |
| `GET` | `/admin/events/:eventId` | View event details |
| `GET` | `/admin/events/:eventId/edit` | Event editing form |
| `POST` | `/admin/events/:eventId/edit` | Update event details |
| `POST` | `/admin/events/:eventId/cancel` | Cancel an event |
| `POST` | `/admin/events/:eventId/delete` | Delete an event only when it has no registrations |
| `GET` | `/admin/events/:eventId/registrations` | Review registrations for an event |
| `POST` | `/admin/registrations/:registrationId/approve` | Approve a pending registration |
| `POST` | `/admin/registrations/:registrationId/reject` | Reject a pending registration |

Admin routes require both authentication and the `admin` role.
Participants can cancel their own pending or approved registration before its event starts. Only pending registrations can be reviewed by admins.

## Event Filters

The event listing accepts server-side query parameters:

- `filter=active|all|upcoming|ongoing|completed|cancelled`
- `category=<category>`
- `search=<title>`
- `sort=date-asc|date-desc`

The default `active` filter includes upcoming and ongoing events.

## Middleware Requirements

- `requireAuth` redirects unauthenticated users to `/auth/login`.
- `requireRole(role)` denies users who do not have the required role.
- `errorHandler` renders a safe EJS error page and does not expose internal errors.

## Session and Authorization Notes

User identity is stored in the server session, not as trusted request data. Session values must be regenerated after login and destroyed after logout.
