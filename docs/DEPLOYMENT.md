# Deployment Preparation

The app is prepared for a Node.js web service with MongoDB Atlas, such as Render. Deploying requires a GitHub repository and a MongoDB Atlas database.

## Before deploying

1. Push the project to a private or public GitHub repository. Do not commit `.env`, passwords, MongoDB credentials, or uploaded images.
2. Create an Atlas database and a database user with access only to the application database.
3. Configure Atlas Network Access to allow the web service's outbound IP addresses. Avoid a permanent `0.0.0.0/0` rule when possible.
4. Confirm the production service has persistent storage for uploaded event images. The app writes them to `public/uploads/events/`. With Render's default project root, mount its persistent disk at `/opt/render/project/src/public/uploads/events`; if you configure another root directory, mount the corresponding `public/uploads/events` path instead. Without persistent storage, local image files can disappear on redeploy or restart; use object storage instead if a persistent disk is unavailable.

## Render web service

Create a Web Service from the GitHub repository with:

- **Runtime:** Node
- **Build command:** `npm ci`
- **Start command:** `npm start`
- **Health check path:** `/health`
- **Node version:** 20.19.0 or later

Add these environment variables in the service settings:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Atlas connection URI for the application database |
| `SESSION_SECRET` | A new random value of at least 32 characters |

Render supplies `PORT`; do not override it with a fixed production port. For a strong session secret, generate one locally with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Keep the generated secret private and set it only in the hosting provider's environment settings.

## Create the first admin

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the environment where the seed command will run. Then run this once from a trusted machine or provider shell that can connect to Atlas:

```text
npm run seed:admin
```

Use the production `MONGODB_URI`. The password must be at least 12 characters and no more than 72 UTF-8 bytes. The seed command updates the password if that admin already exists, so do not configure it as an automatic build, start, or deploy command. Remove `ADMIN_PASSWORD` from the web service environment after successful seeding if it is not otherwise needed.

## Verify after deployment

1. Open `/health`; it should return HTTP 200 with `{"status":"ok"}` after the MongoDB connection is ready.
2. Sign in using the seeded admin and confirm an event can be created.
3. Upload a small PNG, JPG, or WebP image and confirm it remains available after a service restart.
4. Create a participant account, submit an event registration, and test admin approval/rejection.
5. Confirm sessions survive an app restart; sessions are stored in MongoDB.

## Local environment notes

`.env.example` is a template and is not loaded automatically. Copy it to `.env`, then fill in local values. In production, set environment variables through the hosting provider; do not upload `.env`.
