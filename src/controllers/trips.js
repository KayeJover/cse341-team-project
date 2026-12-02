
import {
    getTripById as findTripById,
    getAllTrips as findAllTrips,
} from "../models/trips.js";

import Trip from "../models/schemas/trips.js";

export async function getTripById(req, res) {
    try {
        const { tripId } = req.params;

        const trip = await findTripById(tripId);

        if (!trip) {
            return res.status(404).json({
                message: "Trip not found",
            });
        }

        return res.status(200).json({ trip });
    } catch (error) {
        console.error("Error fetching trip:", error);

        return res.status(500).json({
            message: "Failed to fetch trip",
        });
    }
}

export async function getAllTrips(req, res) {
    try {
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        const { keyword = "", region = "all", season = "all" } = req.query;

        // Validate pagination parameters
        if (
            !Number.isInteger(page) ||
            !Number.isInteger(limit) ||
            page < 1 ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                message: "Invalid pagination parameters. Page must be a positive integer and limit must be between 1 and 100."
            });
        }

        // Validate search parameters
        if (
            typeof keyword !== "string" ||
            typeof region !== "string" ||
            typeof season !== "string"
        ) {
            return res.status(400).json({
                message: "Invalid search or filter parameters."
            });
        }

        const result = await findAllTrips(page, limit, {
            keyword: keyword.trim(),
            region,
            season
        });

        return res.status(200).json(result);

    } catch (error) {
        console.error("Error fetching trips:", error);

        return res.status(500).json({
            message: "Failed to fetch trips"
        });
    }
}

/**
 * EJS controller: Render the trips list page.
 * Trip data and filter options are loaded by client-side JavaScript.
 */
export function renderTripListPage(req, res) {
    return res.render("trips/list", {
        title: "Scenic Train Trips",
    });
}

/**
 * EJS controller: Render an individual trip details page.
 * The trip itself is loaded here; schedules are loaded separately by the API.
 */
export async function renderTripDetailsPage(req, res) {
    try {
        const { tripId } = req.params;

        const details = await findTripById(tripId);

        if (!details) {
            return res.status(404).render("errors/404", {
                title: "Trip Not Found",
            });
        }

        return res.render("trips/details", {
            title: "Trip Details",
            details,
        });
    } catch (error) {
        console.error("Error retrieving trip details:", error);

        return res.status(500).render("errors/500", {
            title: "Server Error",
        });
    }
}


const createTripFields = [
    "id",
    "name",
    "description",
    "region",
    "startStation",
    "endStation",
    "duration",
    "distance",
    "highlights",
    "bestSeason",
    "operatingMonths",
    "imageUrl",
];

const updateTripFields = [
    "name",
    "description",
    "region",
    "startStation",
    "endStation",
    "duration",
    "distance",
    "highlights",
    "bestSeason",
    "operatingMonths",
    "imageUrl",
];

function pickFields(body, allowedFields) {
    return Object.fromEntries(
        Object.entries(body).filter(([field]) =>
            allowedFields.includes(field)
        )
    );
}

// POST /api/trips

export async function createTrip(req, res) {
    try {
        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                message: "A valid trip object is required.",
            });
        }

        const tripData = pickFields(req.body, createTripFields);

        // Check whether the trip ID already exists.
        const existingTrip = await Trip.findOne({
            id: tripData.id,
        }).lean();

        if (existingTrip) {
            return res.status(409).json({
                message: "A trip with this ID already exists.",
            });
        }

        const trip = await Trip.create(tripData);

        return res.status(201).json({
            message: "Trip created successfully.",
            trip,
        });
    } catch (error) {
        // Also handle duplicate-key errors from MongoDB.
        if (error.code === 11000) {
            return res.status(409).json({
                message: "A trip with this ID already exists.",
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid trip information.",
                errors: Object.values(error.errors).map(
                    (item) => item.message
                ),
            });
        }

        console.error("Error creating trip:", error);

        return res.status(500).json({
            message: "Failed to create trip.",
        });
    }
}

// PUT /api/trips/:tripId
export async function updateTrip(req, res) {
    try {
        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                message: "A valid trip update object is required.",
            });
        }

        const updates = pickFields(req.body, updateTripFields);

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "At least one valid field is required.",
            });
        }

        const trip = await Trip.findOneAndUpdate(
            { id: req.params.tripId },
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true,
            }
        ).lean();

        if (!trip) {
            return res.status(404).json({
                message: "Trip not found.",
            });
        }

        return res.status(200).json({
            message: "Trip updated successfully.",
            trip,
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid trip information.",
                errors: Object.values(error.errors).map(
                    (item) => item.message
                ),
            });
        }

        console.error("Error updating trip:", error);

        return res.status(500).json({
            message: "Failed to update trip.",
        });
    }
}

// DELETE /api/trips/:tripId
export async function deleteTrip(req, res) {
    try {
        const trip = await Trip.findOneAndDelete({
            id: req.params.tripId,
        }).lean();

        if (!trip) {
            return res.status(404).json({
                message: "Trip not found.",
            });
        }

        return res.status(200).json({
            message: "Trip deleted successfully.",
            trip,
        });
    } catch (error) {
        console.error("Error deleting trip:", error);

        return res.status(500).json({
            message: "Failed to delete trip.",
        });
    }
}
