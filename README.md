# IRCTC Simulation Backend API

A Node.js/Express REST API that simulates the core functionality of the Indian Railway Catering and Tourism Corporation (IRCTC) ticketing system. It supports user authentication, train management, seat availability checking, ticket booking, PNR tracking, and booking cancellation.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
  - [Auth Routes](#auth-routes)
  - [Train Routes](#train-routes)
  - [Booking Routes](#booking-routes)
- [Data Models](#data-models)
- [Features](#features)
- [Notes](#notes)

---

## Tech Stack

| Layer        | Technology                              |
|-------------|------------------------------------------|
| Runtime      | Node.js (ES Modules)                    |
| Framework    | Express.js v5                           |
| Database     | MongoDB (via Mongoose v8)               |
| Auth         | JWT (jsonwebtoken) + bcryptjs           |
| Dev Server   | Nodemon                                 |
| Config       | dotenv                                  |
| CORS         | cors                                    |

---

## Project Structure

```
irctc/
└── server/
    ├── server.js                  # Entry point — Express app setup
    ├── .env                       # Environment variables
    ├── package.json
    ├── config/
    │   └── db.js                  # MongoDB connection
    ├── models/
    │   ├── User.js                # User schema (with payment methods & passenger list)
    │   ├── train.js               # Train schema (with class-wise seat data)
    │   └── bookings.js            # Booking schema (PNR, passengers, payment)
    ├── controllers/
    │   ├── authController.js      # Register, login, profile CRUD
    │   ├── trainController.js     # Add, list, search trains
    │   └── bookingController.js   # Check availability, book, cancel, PNR lookup
    ├── middleware/
    │   └── authMiddleware.js      # JWT protect middleware
    └── routes/
        ├── authRoutes.js          # /api/auth/*
        ├── trainRoutes.js         # /api/trains/*
        └── bookingRoute.js        # /api/bookings/*
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB (local instance or Atlas URI)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd irctc/server

# Install dependencies
npm install
```

### Run the Server

```bash
npm start
```

The server will start on `http://localhost:5000` by default.

---

## Environment Variables

Create a `.env` file in the `server/` directory with the following:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/IRCTC
JWT_SECRET=your_jwt_secret_key
```

> **Note:** Never commit your `.env` file to version control. Add it to `.gitignore`.

---

## API Reference

All JSON responses follow this general shape:

```json
{
  "success": true,
  "data": { ... }
}
```

Errors return an appropriate HTTP status code with a `message` field.

---

### Auth Routes

Base path: `/api/auth`

#### Register a New User

```
POST /api/auth/register
POST /api/auth/signup       (alias)
```

**Request Body:**

```json
{
  "name": "Venkatesh",
  "email": "venkatesh@gmail.com",
  "phone": "9876543210",
  "password": "yourpassword",
  "role": "user"            
}
```

- `email` must be a `@gmail.com` address.
- `phone` must be exactly 10 digits.
- `role` is optional; defaults to `"user"`. Set to `"admin"` for admin access.

**Response (201):**

```json
{
  "success": true,
  "token": "<jwt_token>",
  "user": { "id": "...", "name": "...", "email": "...", "phone": "...", "role": "user" }
}
```

---

#### Login

```
POST /api/auth/login
POST /api/auth/signin       (alias)
```

**Request Body:**

```json
{
  "email": "venkatesh@gmail.com",
  "password": "yourpassword"
}
```

**Response (200):**

```json
{
  "success": true,
  "token": "<jwt_token>",
  "user": { ... }
}
```

---

#### Get Own Profile *(Protected)*

```
GET /api/auth/profile
Authorization: Bearer <token>
```

---

#### Update Own Profile *(Protected)*

```
PUT /api/auth/updateprofile
Authorization: Bearer <token>
```

**Request Body (any combination of):**

```json
{
  "name": "New Name",
  "email": "new@gmail.com",
  "phone": "9999999999",
  "password": "newpassword"
}
```

---

#### Get All Users *(Admin only)*

```
GET /api/auth/users
Authorization: Bearer <admin_token>
```

---

#### Update a User by Admin *(Admin only)*

```
PUT /api/auth/user/:id
Authorization: Bearer <admin_token>
```

---

#### Delete a User *(Admin only)*

```
DELETE /api/auth/user/:id
Authorization: Bearer <admin_token>
```

---

### Train Routes

Base path: `/api/trains`

#### Add a Train *(Protected)*

```
POST /api/trains/add
Authorization: Bearer <token>
```

**Request Body:**

```json
{
  "trainNumber": "12345",
  "trainName": "Rajdhani Express",
  "from": "Delhi",
  "to": "Mumbai",
  "departureTime": "06:00",
  "arrivalTime": "22:00",
  "classes": {
    "general":  { "totalSeats": 200, "availableSeats": 200, "price": 300  },
    "ac3":      { "totalSeats": 100, "availableSeats": 100, "price": 900  },
    "ac2":      { "totalSeats": 50,  "availableSeats": 50,  "price": 1400 },
    "ac1":      { "totalSeats": 20,  "availableSeats": 20,  "price": 2500 }
  }
}
```

---

#### Get All Trains *(Public)*

```
GET /api/trains/all
```

---

#### Search Trains by Route *(Public)*

```
GET /api/trains/search?from=Delhi&to=Mumbai
```

Query parameters are case-insensitive (regex match).

---

### Booking Routes

Base path: `/api/bookings`

All booking routes except PNR lookup require authentication.

#### Check Seat Availability *(Protected)*

```
POST /api/bookings/check-availability
Authorization: Bearer <token>
```

**Request Body:**

```json
{
  "trainId": "<train_object_id>",
  "travelClass": "ac3",
  "passengers": [
    { "name": "Venkatesh", "age": 28, "gender": "male", "berthPreference": "lower" }
  ]
}
```

**Response (200):**

```json
{
  "success": true,
  "message": "Seats available. Proceed to payment.",
  "totalAmount": 900,
  "travelClass": "ac3",
  "seatsRequested": 1,
  "seatsAvailable": 100,
  "trainDetails": { ... }
}
```

---

#### Book Tickets *(Protected)*

```
POST /api/bookings/book
Authorization: Bearer <token>
```

**Request Body:** Same as check-availability.

The booking flow:
1. Verifies seat availability.
2. Simulates a payment (80% success rate).
3. Generates a unique 10-digit PNR number.
4. Creates the booking and decrements available seats.

**Response (201):**

```json
{
  "success": true,
  "message": "Booking confirmed successfully!",
  "bookingDetails": {
    "pnrNumber": "1234567890",
    "trainName": "Rajdhani Express",
    "travelClass": "ac3",
    "passengers": [ ... ],
    "totalSeats": 1,
    "totalAmount": 900,
    "bookingStatus": "confirmed"
  },
  "payment": {
    "paymentId": "PAY1712345678900",
    "amount": 900,
    "status": "completed"
  }
}
```

---

#### Cancel a Booking *(Protected)*

```
DELETE /api/bookings/cancel/:bookingId
Authorization: Bearer <token>
```

Only the user who made the booking can cancel it. Cancelled seats are returned to the train's available count.

---

#### Get My Bookings *(Protected)*

```
GET /api/bookings/my-bookings
Authorization: Bearer <token>
```

Returns all bookings for the authenticated user, with train details populated.

---

#### Look Up Booking by PNR *(Public)*

```
GET /api/bookings/pnr/:pnr
```

Returns booking details including passenger list, payment status, and train info.

---

## Data Models

### User

| Field               | Type     | Notes                                          |
|--------------------|----------|------------------------------------------------|
| `name`             | String   | Required                                       |
| `email`            | String   | Required, unique                               |
| `password`         | String   | Stored as bcrypt hash                          |
| `role`             | String   | `"user"` (default) or `"admin"`                |
| `paymentMethods`   | Array    | Sub-documents: `type`, `details`               |
| `passengerMasterList` | Array | Saved passengers: `name`, `age`, `gender`, `berthPreference` |

### Train

| Field            | Type   | Notes                             |
|-----------------|--------|-----------------------------------|
| `trainNumber`   | String | Required, unique                  |
| `trainName`     | String | Required                          |
| `from`          | String | Origin station                    |
| `to`            | String | Destination station               |
| `departureTime` | String | e.g. `"06:00"`                    |
| `arrivalTime`   | String | e.g. `"22:00"`                    |
| `classes`       | Object | `general`, `ac3`, `ac2`, `ac1` — each with `totalSeats`, `availableSeats`, `price` |

### Booking

| Field           | Type     | Notes                                          |
|----------------|----------|------------------------------------------------|
| `user`         | ObjectId | Ref: User                                      |
| `train`        | ObjectId | Ref: Train                                     |
| `travelClass`  | String   | `general`, `ac3`, `ac2`, or `ac1`              |
| `pnrNumber`    | String   | Unique 10-digit number                         |
| `passengers`   | Array    | `name`, `age`, `gender`, `berthPreference`     |
| `totalSeats`   | Number   |                                                |
| `totalAmount`  | Number   | Calculated as `passengers × pricePerSeat`      |
| `bookingStatus`| String   | `pending`, `confirmed`, `cancelled`            |
| `paymentStatus`| String   | `pending`, `completed`, `failed`               |
| `paymentId`    | String   | Simulated payment ID (`PAY<timestamp>`)        |

---

## Features

- JWT-based authentication with a 30-day token expiry
- Role-based access control (user vs. admin)
- Gmail-only email validation on registration
- 10-digit phone number validation
- Passwords hashed with bcrypt (salt rounds: 10)
- Four travel classes per train: General, AC3, AC2, AC1
- Real-time seat availability check before booking
- Simulated payment processing (80% success rate)
- Auto-generated 10-digit PNR numbers
- Seat count automatically restored on booking cancellation
- PNR-based public booking lookup (no auth required)

---

## Notes

- The payment simulation is intentional — in a production system this should be replaced with a real payment gateway integration (e.g., Razorpay, Stripe).
- The `.env` file in this repository contains a local MongoDB URI and a sample JWT secret. Replace both before deploying.
- The project uses ES Module syntax (`import`/`export`). Ensure your Node.js version supports it, or keep `"type": "module"` in `package.json`.
- Admin routes currently use the `protect` middleware but check `req.user.role === "admin"` inside the controller rather than a separate admin middleware. Consider extracting this into a dedicated `adminOnly` middleware for cleaner separation of concerns.
