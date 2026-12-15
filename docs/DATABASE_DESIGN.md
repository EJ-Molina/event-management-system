# Database Design

## Collections

The application uses three primary MongoDB collections:

1. `users`
2. `events`
3. `registrations`

## Users

The `User` model stores administrator and participant accounts.

| Field | Type | Requirements |
|---|---|---|
| `fullName` | String | Required |
| `email` | String | Required, normalized, unique |
| `passwordHash` | String | Required; bcrypt hash |
| `role` | String | `admin` or `participant` |
| `createdAt` | Date | Added automatically |
| `updatedAt` | Date | Added automatically |

Public registration always creates a `participant`. Admin accounts are created through a controlled seed script.

### Password and Contact Security

Passwords use bcrypt with a high work factor and are never decrypted.

## Events

The `Event` model stores the schedule and organizer information.

| Field | Type | Requirements |
|---|---|---|
| `title` | String | Required |
| `description` | String | Required |
| `category` | String | Required |
| `coverImageUrl` | String | Optional uploaded image path (PNG, JPG, or WebP) |
| `venue` | String | Required |
| `startAt` | Date | Required |
| `endAt` | Date | Required and later than `startAt` |
| `registrationDeadline` | Date | Required and not later than `startAt` |
| `capacity` | Number | Positive integer |
| `createdBy` | ObjectId | References `User` |
| `isCancelled` | Boolean | Defaults to `false` |
| `cancellationReason` | String | Required after cancellation |

`createdBy` demonstrates an event-to-admin relationship. A cancelled event retains all existing registration records.

## Registrations

The `Registration` model connects participants to events.

| Field | Type | Requirements |
|---|---|---|
| `participant` | ObjectId | References `User` |
| `event` | ObjectId | References `Event` |
| `status` | String | `pending`, `approved`, `rejected`, or `cancelled` |
| `registeredAt` | Date | Set when the registration is created |
| `updatedAt` | Date | Updated with status changes |

A compound unique index on `{ participant: 1, event: 1 }` prevents duplicate registration records.

## Relationships

```text
User (participant)  1  <---->  many Registration  many  <---->  1 Event
User (admin)        1  ----->  many Event
```

An event is created by one admin. A registration belongs to one participant and one event.

## Populated Data

Mongoose `populate()` will be used for:

- event organizer details through `Event.createdBy`;
- registration participant details through `Registration.participant`;
- participant registration event details through `Registration.event`.

This avoids duplicating names and event information in each registration record.
