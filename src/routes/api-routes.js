
// src/routes/api-routes.js

import { Router } from "express";

import {
    register,
    login,
    logout,
} from "../controllers/auth.js";

import { requireApiLogin, requireApiRole, requireAuth } from "../middleware/auth.js";

import {
    getAllTrips,
    getTripById,
    createTrip,
    updateTrip,
    deleteTrip,
} from "../controllers/trips.js";

import {
    getAllSchedulesHandler,
    getScheduleByIdHandler,
    getSchedulesForTrip,
    getSchedulesForTripAndMonth,
} from "../controllers/schedules.js";

import {
    getAllStations,
    getStationById,
} from "../controllers/stations.js";

import {
    getAllTrains,
    getTrainById,
} from "../controllers/trains.js";
import {
    getAllTicketClasses,
    getTicketClassesForDay
} from "../controllers/ticket-classes.js";

import {
    getAllBookings,
    getBookingHandler,
    createBookingHandler,
    updateBookingHandler,
    deleteBookingHandler,
} from "../controllers/bookings.js";

import usersRouter from "./users-routes.js";

const router = Router();
router.use("/users", usersRouter);

// ==========================================
// AUTHENTICATION API
// ==========================================

// Register
router.post("/auth/register", register);

// Login
router.post("/auth/login", login);

// Logout
router.post("/auth/logout", logout);

// Get currently authenticated user
router.get("/auth/me", requireAuth, (req, res) => {
    return res.status(200).json({
        user: req.session.user,
    });
});

// ==========================================
// TRIPS API
// ==========================================

/**
 * @swagger
 * tags:
 *   name: Trips
 *   description: Scenic train trips
 */

/**
 * @swagger
 * /trips:
 *   get:
 *     summary: Get all trips
 *     description: Retrieve trips with pagination, keyword search, and region and season filters.
 *     tags: [Trips]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *         description: Number of trips per page
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         description: Search trip names and descriptions
 *       - in: query
 *         name: region
 *         schema:
 *           type: string
 *           default: all
 *         description: Filter trips by region
 *       - in: query
 *         name: season
 *         schema:
 *           type: string
 *           default: all
 *         description: Filter trips by season
 *     responses:
 *       200:
 *         description: Paginated list of trips
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginatedTripsResponse'
 *       400:
 *         description: Invalid pagination, search, or filter parameters
 *       500:
 *         description: Failed to fetch trips
 */

/**
 * @swagger
 * /trips/{tripId}:
 *   get:
 *     summary: Get a trip by ID
 *     tags: [Trips]
 *     parameters:
 *       - in: path
 *         name: tripId
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique trip ID
 *     responses:
 *       200:
 *         description: Trip found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 trip:
 *                   $ref: '#/components/schemas/Trip'
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Failed to fetch trip
 *
 */

/**
 * @swagger
 * /trips:
 *   post:
 *     summary: Create a new trip
 *     description: Creates a trip. Administrator access is required.
 *     tags: [Trips]
 *     security:
 *       - sessionCookie: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TripCreateRequest'
 *     responses:
 *       201:
 *         description: Trip created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TripWriteResponse'
 *       400:
 *         description: Invalid trip information
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Administrator access required
 *       409:
 *         description: A trip with this ID already exists
 *       500:
 *         description: Failed to create trip
 */

/**
 * @swagger
 * /trips/{tripId}:
 *   put:
 *     summary: Update an existing trip
 *     description: Updates an existing trip. Administrator access is required.
 *     tags: [Trips]
 *     security:
 *       - sessionCookie: []
 *     parameters:
 *       - in: path
 *         name: tripId
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique trip ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TripUpdateRequest'
 *     responses:
 *       200:
 *         description: Trip updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TripWriteResponse'
 *       400:
 *         description: Invalid or empty update information
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Administrator access required
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Failed to update trip
 */

/**
 * @swagger
 * /trips/{tripId}:
 *   delete:
 *     summary: Delete a trip
 *     description: Deletes an existing trip. Administrator access is required.
 *     tags: [Trips]
 *     security:
 *       - sessionCookie: []
 *     parameters:
 *       - in: path
 *         name: tripId
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique trip ID
 *     responses:
 *       200:
 *         description: Trip deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TripWriteResponse'
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Administrator access required
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Failed to delete trip
 */

// Trips routes
router.get("/trips", getAllTrips);
router.get("/trips/:tripId", getTripById);

// Administrator-only Trips write routes
router.post("/trips", requireApiRole("admin"), createTrip);
router.put("/trips/:tripId", requireApiRole("admin"), updateTrip);
router.delete("/trips/:tripId", requireApiRole("admin"), deleteTrip);

// ==========================================
// STATIONS API
// ==========================================

router.get("/stations", getAllStations);
router.get("/stations/:stationId", getStationById);

// ==========================================
// TRAINS API
// ==========================================


/**
 * @swagger
 * /trains:
 *   get:
 *     summary: Get all trains with pagination and keyword search
 *     description: Retrieves trains with pagination. Optionally searches train names, operators, and types.
 *     tags: [Trains]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 10
 *           default: 10
 *         description: Number of trains per page
 *       - in: query
 *         name: search
 *         required: false
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Search trains by name, operator, or type (case-insensitive)
 *         example: express
 *     responses:
 *       200:
 *         description: Paginated list of trains matching the search
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 trains:
 *                   type: array
 *                   items:
 *                     type: object
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     totalItems:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     currentPage:
 *                       type: integer
 *                     itemsPerPage:
 *                       type: integer
 *                     search:
 *                       type: string
 *       400:
 *         description: Invalid pagination or search parameters
 *       500:
 *         description: Failed to fetch trains
 */


router.get("/trains", getAllTrains);
router.get("/trains/:id", getTrainById);

// ==========================================
// BOOKINGS API
// ==========================================


/**
 * @swagger
 * /trips/{tripId}/schedules:
 *   get:
 *     summary: Get schedules for a trip
 *     description: Retrieves active schedules for a trip, optionally filtered by operating month.
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: path
 *         name: tripId
 *         required: true
 *         description: Unique ID of the trip
 *         schema:
 *           type: string
 *         example: alpine-panorama
 *       - in: query
 *         name: month
 *         required: false
 *         description: Operating month number (1 through 12)
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         example: 4
 *     responses:
 *       200:
 *         description: Schedules retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 count:
 *                   type: integer
 *                 schedules:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Schedule'
 *       400:
 *         description: Invalid month parameter
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Internal server error
 */


/**
 * @swagger
 * components:
 *   securitySchemes:
 *     sessionCookie:
 *       type: apiKey
 *       in: cookie
 *       name: kizuna.sid
 *   schemas:
 *     Schedule:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           example: "6af43023042585ddcb195056"
 *         id:
 *           type: integer
 *           example: 1
 *         tripId:
 *           type: string
 *           example: alpine-panorama
 *         departureTime:
 *           type: string
 *           example: "08:30"
 *         arrivalTime:
 *           type: string
 *           example: "13:00"
 *         daysOfWeek:
 *           type: array
 *           items:
 *             type: string
 *         status:
 *           type: boolean
 *           example: true
 *
 *     ApiError:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: Trip not found
 * 
 *     Trip:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         region:
 *           type: string
 *         startStation:
 *           type: string
 *         endStation:
 *           type: string
 *         duration:
 *           type: string
 *         distance:
 *           type: number
 *         highlights:
 *           type: array
 *           items:
 *             type: string
 *         bestSeason:
 *           type: string
 *         operatingMonths:
 *           type: array
 *           items:
 *             type: integer
 *         imageUrl:
 *           type: string
 *
 *     TripCreateRequest:
 *       type: object
 *       description: Fields accepted when creating a trip
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         region:
 *           type: string
 *         startStation:
 *           type: string
 *         endStation:
 *           type: string
 *         duration:
 *           type: string
 *         distance:
 *           type: number
 *         highlights:
 *           type: array
 *           items:
 *             type: string
 *         bestSeason:
 *           type: string
 *         operatingMonths:
 *           type: array
 *           items:
 *             type: integer
 *         imageUrl:
 *           type: string
 *
 *     TripUpdateRequest:
 *       type: object
 *       description: Fields accepted when updating a trip. The ID cannot be changed.
 *       properties:
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         region:
 *           type: string
 *         startStation:
 *           type: string
 *         endStation:
 *           type: string
 *         duration:
 *           type: string
 *         distance:
 *           type: number
 *         highlights:
 *           type: array
 *           items:
 *             type: string
 *         bestSeason:
 *           type: string
 *         operatingMonths:
 *           type: array
 *           items:
 *             type: integer
 *         imageUrl:
 *           type: string
 *
 *     TripWriteResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *         trip:
 *           $ref: '#/components/schemas/Trip'
 *
 *     PaginatedTripsResponse:
 *       type: object
 *       properties:
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Trip'
 *         pagination:
 *           type: object
 *           properties:
 *             currentPage:
 *               type: integer
 *             limit:
 *               type: integer
 *             totalRecords:
 *               type: integer
 *             totalPages:
 *               type: integer
 *         filters:
 *           type: object
 *           properties:
 *             regions:
 *               type: array
 *               items:
 *                 type: string
 *             seasons:
 *               type: array
 *               items:
 *                 type: string
 */

router.get(
    "/trips/:tripId/schedules",
    (req, res) => {
        if (req.query.month !== undefined) {
            return getSchedulesForTripAndMonth(req, res);
        }

        return getSchedulesForTrip(req, res);
    }
);


// ==========================================
// SCHEDULES API
// ==========================================

/**
 * @swagger
 * tags:
 *   name: Schedules
 *   description: Train schedule information
 */

/**
 * @swagger
 * /schedules:
 *   get:
 *     summary: Get all schedules
 *     description: Retrieves all active and inactive schedules.
 *     tags: [Schedules]
 *     responses:
 *       200:
 *         description: Schedules retrieved successfully
 *       500:
 *         description: Internal server error
 */
router.get("/schedules", getAllSchedulesHandler);

/**
 * @swagger
 * /schedules/{scheduleId}:
 *   get:
 *     summary: Get a schedule by ID
 *     tags: [Schedules]
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Unique schedule ID
 *     responses:
 *       200:
 *         description: Schedule retrieved successfully
 *       400:
 *         description: Invalid schedule ID
 *       404:
 *         description: Schedule not found
 *       500:
 *         description: Internal server error
 */
router.get("/schedules/:scheduleId", getScheduleByIdHandler);



/**
 * @swagger
 * tags:
 *   name: Bookings
 *   description: Manage passenger train bookings
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Passenger:
 *       type: object
 *       required:
 *         - firstName
 *         - lastName
 *         - email
 *         - phone
 *       properties:
 *         firstName:
 *           type: string
 *           example: John
 *         lastName:
 *           type: string
 *           example: Smith
 *         email:
 *           type: string
 *           format: email
 *           example: john@example.com
 *         phone:
 *           type: string
 *           example: "9876543210"
 *
 *     Booking:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: BK123456
 *         scheduleId:
 *           type: integer
 *           example: 1
 *         tripId:
 *           type: string
 *           example: TRIP001
 *         ticketClass:
 *           type: string
 *           enum: [standard, premium, first]
 *         selectedDay:
 *           type: string
 *           enum: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
 *         passengers:
 *           type: array
 *           minItems: 1
 *           maxItems: 8
 *           items:
 *             $ref: '#/components/schemas/Passenger'
 *         unitPrice:
 *           type: number
 *           example: 1200
 *         totalAmount:
 *           type: number
 *           example: 2400
 *         status:
 *           type: string
 *           enum: [confirmed, cancelled]
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *
 *     BookingRequest:
 *       type: object
 *       required:
 *         - scheduleId
 *         - ticketClass
 *         - selectedDay
 *         - passengers
 *       properties:
 *         scheduleId:
 *           type: integer
 *           example: 1
 *         ticketClass:
 *           type: string
 *           enum: [standard, premium, first]
 *         selectedDay:
 *           type: string
 *           enum: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
 *         passengers:
 *           type: array
 *           minItems: 1
 *           maxItems: 8
 *           items:
 *             $ref: '#/components/schemas/Passenger'
 */

/**
 * @swagger
 * /bookings:
 *   get:
 *     summary: Get paginated bookings visible to the signed-in user
 *     description: Administrators see all bookings. Other users see bookings listing their email as a passenger. Results are sorted by booking date, newest first, with 10 bookings per page.
 *     tags: [Bookings]
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         description: Page number to retrieve. Defaults to 1.
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         example: 1
 *     responses:
 *       200:
 *         description: Paginated bookings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 count:
 *                   type: integer
 *                   example: 25
 *                 bookings:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Booking'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     totalBookings:
 *                       type: integer
 *                       example: 25
 *                     hasNextPage:
 *                       type: boolean
 *                       example: true
 *                     hasPreviousPage:
 *                       type: boolean
 *                       example: false
 *       400:
 *         description: Invalid page number. Page must be a positive integer.
 *       401:
 *         description: Sign-in required
 *       500:
 *         description: Server error
 *
 *   post:
 *     summary: Create a booking
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/BookingRequest'
 *     responses:
 *       201:
 *         description: Booking created successfully
 *       400:
 *         description: Invalid booking or passenger information
 *       409:
 *         description: Booking reference already exists
 *       500:
 *         description: Server error
 *
 * /bookings/{bookingId}:
 *   get:
 *     summary: Get a booking by ID
 *     tags: [Bookings]
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking found
 *       401:
 *         description: Sign-in required
 *       403:
 *         description: Booking is outside the signed-in user’s access
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Server error
 *
 *   put:
 *     summary: Update a booking
 *     tags: [Bookings]
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               ticketClass:
 *                 type: string
 *                 enum: [standard, premium, first]
 *               selectedDay:
 *                 type: string
 *                 enum: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
 *               passengers:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 8
 *                 items:
 *                   $ref: '#/components/schemas/Passenger'
 *               status:
 *                 type: string
 *                 enum: [confirmed, cancelled]
 *     responses:
 *       200:
 *         description: Booking updated successfully
 *       400:
 *         description: Invalid update information
 *       401:
 *         description: Sign-in required
 *       403:
 *         description: Booking is outside the signed-in user’s access
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Server error
 *
 *   delete:
 *     summary: Delete a booking
 *     tags: [Bookings]
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking deleted successfully
 *       401:
 *         description: Sign-in required
 *       403:
 *         description: Booking is outside the signed-in user’s access
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Server error
 */

// Bookings routes



/**
 * @swagger
 * /ticket-classes:
 *   get:
 *     summary: Get all ticket classes or filter by weekday
 *     tags: [Ticket Classes]
 *     parameters:
 *       - in: query
 *         name: day
 *         required: false
 *         description: Optional lowercase weekday name
 *         schema:
 *           type: string
 *           enum:
 *             - monday
 *             - tuesday
 *             - wednesday
 *             - thursday
 *             - friday
 *             - saturday
 *             - sunday
 *         example: monday
 *     responses:
 *       200:
 *         description: Matching ticket classes, or an empty array
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ticketClasses:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       class:
 *                         type: string
 *                         enum: [standard, premium, first]
 *                       name:
 *                         type: string
 *                       pricePerKm:
 *                         type: number
 *                         minimum: 0
 *                       amenities:
 *                         type: array
 *                         items:
 *                           type: string
 *                       description:
 *                         type: string
 *                       availableDays:
 *                         type: array
 *                         items:
 *                           type: string
 *                           enum:
 *                             - monday
 *                             - tuesday
 *                             - wednesday
 *                             - thursday
 *                             - friday
 *                             - saturday
 *                             - sunday
 *       400:
 *         description: Empty or invalid weekday parameter
 *         content:
 *           application/json:
 *             example:
 *               message: Invalid day. Use a lowercase weekday name.
 *       500:
 *         description: Unable to retrieve ticket classes
 *         content:
 *           application/json:
 *             example:
 *               message: Unable to retrieve ticket classes.
 */
router.get("/ticket-classes", (req, res) => {
    if (req.query.day !== undefined) {
        return getTicketClassesForDay(req, res);
    }

    return getAllTicketClasses(req, res);
});

// Bookings API
router.get("/bookings", requireApiLogin(), getAllBookings);
router.get("/bookings/:bookingId", requireApiLogin(), getBookingHandler);
// Public booking creation supports guest checkout.
router.post("/bookings", createBookingHandler);
router.put("/bookings/:bookingId", requireApiLogin(), updateBookingHandler);
router.delete("/bookings/:bookingId", requireApiLogin(), deleteBookingHandler);

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
