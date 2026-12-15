# Event Registration System

> **Project status:** The application and automated test suite are implemented and tested locally. It has not yet been published to GitHub or deployed to Render. The repository and live application URLs, along with disposable demo accounts, must be added after those are actually created.

## 1. Project Overview

The Event Registration System is a web application for publishing events and managing participant registrations. Administrators can create and maintain event listings, manage event capacity, and review registration requests. Participants can discover events, request or cancel registrations, and review their personal schedule.

The system keeps event and registration information in MongoDB and uses role-based access so administrators and participants see the pages and actions intended for their roles.

**Intended users**

- **Administrators:** manage events and participant registration requests.
- **Participants:** browse events and manage their own registrations.

## 2. Features

The following features are present in the application and covered by the project’s focused automated tests where applicable.

### Admin

- Dashboard with event and pending-registration summaries.
- Create, edit, and cancel events.
- Upload PNG, JPG, or WebP event cover images.
- Set event capacity and view reserved registration counts.
- Search and filter events by status, category, and title.
- Review registration requests and approve or reject pending requests.
- Delete an event only when it has no registrations; cancellation preserves registration history.

### Participant

- Browse and search available events.
- View event details and registration availability.
- Submit an event registration request.
- Cancel an eligible registration before the event starts.
- Track pending, approved, rejected, and cancelled registration statuses.
- View registration history in **My registrations**.
- View pending and approved registrations in a personal calendar, with a details panel for selected events.

## 3. Technology Stack

| Technology | Purpose and implementation status |
|---|---|
| Node.js | JavaScript runtime; the project requires Node.js 20.19.0 or later. |
| Express.js | HTTP server, middleware, and route handling. |
| MongoDB Atlas | Supported hosted MongoDB database. The example local configuration also supports a local MongoDB instance. |
| Mongoose | MongoDB connection, schemas, validation, indexes, and document queries. |
| EJS | Server-rendered page templates. |
| Bootstrap 5 | Responsive layout and UI components, served from the local `public/vendor` directory. |
| Vanilla JavaScript | Browser interactions, including forms and calendar event selection. |
| express-session | Session-based authentication. |
| connect-mongo | Stores sessions in MongoDB. |
| bcryptjs | One-way password hashing and password verification. |
| AES-256-GCM with Node.js Crypto | **Not implemented.** There is no AES encryption/decryption code or encryption-key environment variable in the current application. |
| Git and GitHub | Intended source control and repository hosting; no Git remote is configured in the current workspace yet. |
| Render | Intended hosting provider; the application has not been deployed there yet. |

Node.js's built-in `crypto` module is used for CSRF tokens and unique upload filenames. This is not field encryption.

## 4. Project Structure

| Folder or file | Responsibility |
|---|---|
| `config/` | Shared configuration, including the Mongoose database connection. |
| `controllers/` | Handles requests, coordinates services and models, and renders responses. |
| `middleware/` | Authentication and role checks, CSRF protection, and event image upload parsing. |
| `models/` | Mongoose schemas for users, events, and registrations. |
| `routes/` | Maps URLs and HTTP methods to controllers, separating public, admin, participant, and event routes. |
| `services/` | Reusable business logic for authentication, event validation/filtering/status, image storage, registration workflows, and calendar generation. |
| `views/` | EJS templates, grouped into admin, participant, event, authentication, and shared partials. |
| `public/` | Browser CSS and JavaScript, local Bootstrap assets, and uploaded event images. |
| `scripts/` | Admin seeding and phase-specific automated tests. |
| `bin/www` | Starts the Express application and selects the configured port. |
| `app.js` | Configures Express, middleware, sessions, view rendering, and route mounting. |
| `package.json` / `package-lock.json` | Dependency declarations, supported Node version, and npm scripts. |
| `docs/` | Supporting database, route/permission, design-system, planning, and deployment documentation. |

## 5. Prerequisites

- Node.js **20.19.0 or later**.
- npm (included with Node.js).
- Git, if cloning the project from GitHub.
- A MongoDB Atlas account and database, or a local MongoDB instance for local development.
- A GitHub account and Render account when publishing and deploying.

## 6. Installation and Setup Guide

### 1. Obtain the source

The current workspace does not have a configured Git remote, so a verified GitHub clone URL is not available yet. After the project is pushed to GitHub, clone it with the repository URL supplied by GitHub:

```powershell
git clone <GitHub-repository-URL>
```

### 2. Navigate to the project

Use the directory created by the clone command. For example, if it is named `event_management_system`:

```powershell
cd event_management_system
```

### 3. Install dependencies

```powershell
npm install
```

### 4. Create the local environment file

In PowerShell:

```powershell
Copy-Item .env.example .env
```

Do not commit `.env`. The `.gitignore` excludes environment files while allowing `.env.example`.

### 5. Configure MongoDB

Set `MONGODB_URI` in `.env` to the connection URI for your own MongoDB Atlas database. Create a database user with only the permissions the app needs and configure Atlas Network Access for your development machine. Do not paste credentials into source code or commit them.

The supplied `.env.example` currently contains a local MongoDB URI for development. Replace it with your Atlas URI when using Atlas.

### 6. Configure the session secret

Generate a private random secret locally:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Set the generated value as `SESSION_SECRET` in `.env`. It must be at least 32 characters. Keep it private.

### 7. AES encryption key

AES-256-GCM field encryption is not part of the current code, so there is no encryption-key setting to configure. Do not invent an environment variable or assume that application fields are encrypted. If this is required for the academic submission, it needs to be implemented and tested before the README can describe it as an active feature.

### 8. Configure initial administrator credentials

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env` for the administrator account. The seed script requires a password of at least 12 characters and no more than 72 UTF-8 bytes.

### 9. Seed the administrator and run tests

Run the seed command once from a trusted environment connected to the configured database:

```powershell
npm run seed:admin
```

The script creates the admin account or updates the password for an existing admin using the configured values. It refuses to overwrite a participant account with the same email. Do not run this automatically as a build or deployment command.

Run the automated test suite:

```powershell
npm test
```

### 10. Start the application

```powershell
npm start
```

The app uses `PORT` when set and otherwise listens on port `3000`. Once started, open `http://localhost:3000`. The `/health` endpoint is available at `http://localhost:3000/health`.

## 7. Environment Variables

Use `.env.example` as the source for local variable names. Never put real credentials or secret values in this README or commit them.

| Variable | Required? | Purpose and expected value |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection URI. Use your own Atlas URI or the local development URI in `.env.example`. |
| `SESSION_SECRET` | Yes | Private random session-signing secret, at least 32 characters. |
| `PORT` | No | HTTP port. Defaults to `3000` when unset. Render supplies this in its environment. |
| `NODE_ENV` | No | Set to `production` in production; enables the secure session-cookie setting. The example uses `development`. |
| `ADMIN_NAME` | For `npm run seed:admin` | Name for the initial administrator account. |
| `ADMIN_EMAIL` | For `npm run seed:admin` | Email address for the initial administrator account. |
| `ADMIN_PASSWORD` | For `npm run seed:admin` | Initial administrator password; at least 12 characters and at most 72 UTF-8 bytes. Remove it from the running service environment after seeding if it is not otherwise needed. |

There is currently no AES encryption-key variable because the application does not implement AES-256-GCM field encryption.

## 8. Database Collections and Relationships

The application has three main domain collections. `connect-mongo` also stores session documents in a separate `sessions` collection.

### Users (`users`)

Stores administrator and participant accounts. Important fields include:

- `_id`: MongoDB ObjectId used as the account identifier.
- `fullName`: required display name.
- `email`: required, normalized, and unique.
- `passwordHash`: required bcrypt hash; the original password is not stored.
- `role`: `admin` or `participant`.
- `createdAt` and `updatedAt`: Mongoose timestamps.

Public account registration creates participant accounts. Admin accounts are created by the seed script.

### Events (`events`)

Stores event details, including title, description, category, optional cover-image path, venue, start and end times, registration deadline, capacity, cancellation state/reason, and timestamps. `createdBy` is an ObjectId reference to the admin `User` who created the event.

### Registrations (`registrations`)

Connects a participant to an event. Important fields include:

- `participant`: ObjectId reference to `User`.
- `event`: ObjectId reference to `Event`.
- `status`: `pending`, `approved`, `rejected`, or `cancelled`.
- `registeredAt`, `createdAt`, and `updatedAt`: registration timestamps.

A unique compound index on `{ participant, event }` prevents duplicate registration records for the same participant and event.

### Relationships

```text
User (participant) 1 ───── many Registration many ───── 1 Event
User (admin)       1 ───── many Event
```

Each registration refers to one participant and one event. Each event refers to its creating admin.

### Mongoose `populate()` usage

- Participant dashboard and registration-history queries populate `Registration.event` to display event information alongside each registration. See `controllers/registrationController.js`.
- Admin registration review populates `Registration.participant` with the participant's `fullName` and `email`, also in `controllers/registrationController.js`.
- Admin event listings and event details populate `Event.createdBy` with the creator's `fullName`. See `controllers/adminController.js`.

## 9. Authentication and Security

- **Session-based authentication:** After a successful login, the server stores the user's ID, name, and role in the session. The browser receives the `event.sid` cookie; the session data is stored in MongoDB by `connect-mongo`.
- **Role-based access control:** Admin and participant routes check the authenticated session and required role before allowing access.
- **Password hashing:** `bcryptjs` hashes passwords with 12 salt rounds. Hashing is one-way; passwords are verified by comparison and cannot be decrypted.
- **AES-256-GCM field encryption:** Not implemented in the current application. No database field is encrypted using AES by application code, and no encryption key is configured. Do not treat bcrypt password hashing as field encryption; they solve different problems.
- **Session-cookie settings:** The cookie is HTTP-only, uses `SameSite=Lax`, has a 24-hour max age, and is marked `Secure` when `NODE_ENV=production`. MongoDB sessions have a 24-hour TTL.
- **Environment-variable protection:** `.env` is ignored by Git. Configure production secrets in the hosting provider rather than committing them.
- **Other protections:** The app uses Helmet security headers and CSRF tokens for state-changing requests.

## 10. Test Accounts

No disposable demonstration accounts are intentionally provisioned by this source tree, and the application has not been deployed with verified demo credentials. Therefore, this README does not publish login credentials.

To create accounts for a demonstration:

- Create an administrator using the `ADMIN_*` variables and `npm run seed:admin`.
- Create a participant through the application's participant registration page.

Do not use personal or production credentials as demonstration accounts.

## 11. Deployed Application and Repository

- **Render application:** Not deployed yet. There is no verified live application URL.
- **GitHub repository:** No Git remote is configured in the current workspace, so a verified repository URL is not available.

Update this section with the actual URLs after the GitHub repository is published and the Render service is deployed. The deployment setup is documented in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## 12. Troubleshooting

### MongoDB connection fails

- Confirm `MONGODB_URI` is set and correctly formatted.
- For Atlas, confirm the database user credentials, database access permissions, and Network Access allowlist.
- Confirm the database service is available. Startup and the `/health` endpoint depend on a working database connection.

### Application reports missing environment variables

- Confirm `.env` exists in the project root and contains `MONGODB_URI` and `SESSION_SECRET`.
- `SESSION_SECRET` must contain at least 32 characters.
- `.env.example` is a template and is not a replacement for setting your local values.

### Login or session problems

- Confirm the account exists and the email is entered correctly.
- Confirm the application can connect to MongoDB; sessions are stored there.
- In production, serve the site over HTTPS because the session cookie is marked secure.
- Logging out destroys the server-side session. Logging in regenerates it.

### Administrator seeding fails

- Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` before running `npm run seed:admin`.
- The seed password must meet the 12-character minimum and 72 UTF-8 byte maximum.
- The seed script will not replace a participant account with an administrator.

### Port or startup errors

- Confirm Node.js is version 20.19.0 or later and run `npm install`.
- Check whether another process is already using the selected port.
- The application uses `PORT` if supplied and defaults to `3000`.

### Uploaded images disappear after deployment

Uploaded event images are saved under `public/uploads/events/`. A production deployment needs persistent storage mounted at that path or an alternative persistent object-storage solution. See the deployment guide before configuring a production service.

## 13. Project Status

- Application implementation: **implemented**.
- Automated test suite: **passed locally** with `npm test` on 2026-12-16.
- GitHub publication: **not completed**; no remote is configured in this workspace.
- Render deployment: **not completed**.
- AES-256-GCM field encryption: **not implemented**.
- Demonstration accounts: **not provisioned or verified**.

This README is accurate for the current pre-deployment implementation. It must be updated after publication/deployment with the actual repository and Render URLs and any verified demonstration accounts. Do not describe the project as deployed or the README as deployment-final until those items have been completed.
