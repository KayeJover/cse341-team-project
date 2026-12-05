
import { describe, expect, test } from "vitest";
import request from "supertest";

import app from "../app.js";
import { getDb } from "../src/db/connect.js";

const password = "Rail-test-password42";

const newTrip = {
    id: "test-mountain-express",
    name: "Test Mountain Express",
    description: "A test journey through the Japanese mountains.",
    region: "central",
    startStation: "nagoya",
    endStation: "toyama",
    duration: "3 hours",
    distance: 120,
    highlights: ["Mountain views", "Scenic villages"],
    bestSeason: "autumn",
    operatingMonths: [4, 5, 6, 7, 8, 9, 10],
    imageUrl: "/images/routes/test-mountain-express.png",
};

async function signIn(username, role = "customer") {
    const agent = request.agent(app);
    const email = `${username}@example.com`;

    await agent
        .post("/api/auth/register")
        .send({
            displayName: username,
            username,
            email,
            password,
        })
        .expect(201);

    if (role === "admin") {
        const db = getDb();

        const adminRole = await db.collection("roles").findOne({
            name: "admin",
        });

        await db.collection("users").updateOne(
            { username },
            { $set: { role: adminRole._id } }
        );
    }

    await agent
        .post("/api/auth/login")
        .send({ username, password })
        .expect(200);

    return agent;
}

describe("Trips API write operations", () => {
    test("POST /api/trips creates a trip for an administrator", async () => {
        const admin = await signIn("tripcreateadmin", "admin");

        const response = await admin
            .post("/api/trips")
            .send(newTrip)
            .expect(201);

        expect(response.body.message).toBe(
            "Trip created successfully."
        );

        expect(response.body.trip).toMatchObject({
            id: newTrip.id,
            name: newTrip.name,
            region: newTrip.region,
            distance: newTrip.distance,
            bestSeason: newTrip.bestSeason,
        });

        const db = getDb();

        const savedTrip = await db.collection("trips").findOne({
            id: newTrip.id,
        });

        expect(savedTrip).not.toBeNull();
        expect(savedTrip.name).toBe(newTrip.name);
        expect(savedTrip.distance).toBe(newTrip.distance);
    });

    test("POST /api/trips rejects duplicate trip IDs", async () => {
        const admin = await signIn("tripduplicateadmin", "admin");

        const response = await admin
            .post("/api/trips")
            .send({
                ...newTrip,
                id: "alpine-panorama",
            })
            .expect(409);

        expect(response.body.message).toBe(
            "A trip with this ID already exists."
        );
    });

    test("POST /api/trips rejects invalid trip information", async () => {
        const admin = await signIn("tripinvalidadmin", "admin");

        const response = await admin
            .post("/api/trips")
            .send({
                id: "invalid-trip",
                name: "Invalid Trip",
            })
            .expect(400);

        expect(response.body.message).toBe(
            "Invalid trip information."
        );
    });

    test("PUT /api/trips/:tripId updates a trip for an administrator", async () => {
        const admin = await signIn("tripupdateadmin", "admin");

        const response = await admin
            .put("/api/trips/alpine-panorama")
            .send({
                name: "Updated Alpine Panorama Express",
                region: "updated-central",
                distance: 200,
            })
            .expect(200);

        expect(response.body.message).toBe(
            "Trip updated successfully."
        );

        expect(response.body.trip).toMatchObject({
            id: "alpine-panorama",
            name: "Updated Alpine Panorama Express",
            region: "updated-central",
            distance: 200,
        });

        const db = getDb();

        const savedTrip = await db.collection("trips").findOne({
            id: "alpine-panorama",
        });

        expect(savedTrip.name).toBe(
            "Updated Alpine Panorama Express"
        );
        expect(savedTrip.region).toBe("updated-central");
        expect(savedTrip.distance).toBe(200);
    });

    test("PUT /api/trips/:tripId returns 404 for a missing trip", async () => {
        const admin = await signIn("tripmissingupdateadmin", "admin");

        const response = await admin
            .put("/api/trips/nonexistent-trip")
            .send({ name: "Updated Name" })
            .expect(404);

        expect(response.body.message).toBe("Trip not found.");
    });

    test("PUT /api/trips/:tripId rejects an empty update", async () => {
        const admin = await signIn("tripemptyupdateadmin", "admin");

        const response = await admin
            .put("/api/trips/alpine-panorama")
            .send({})
            .expect(400);

        expect(response.body.message).toBe(
            "At least one valid field is required."
        );
    });

    test("DELETE /api/trips/:tripId deletes a trip for an administrator", async () => {
    const admin = await signIn("tripdeleteadmin", "admin");

    const tripToDelete = {
        ...newTrip,
        id: "test-trip-for-deletion",
        name: "Temporary Trip for Deletion",
    };

    // Create a trip without dependent bookings or schedules.
    await admin
        .post("/api/trips")
        .send(tripToDelete)
        .expect(201);

    const response = await admin
        .delete(`/api/trips/${tripToDelete.id}`)
        .expect(200);

    expect(response.body.message).toBe(
        "Trip deleted successfully."
    );

    expect(response.body.trip.id).toBe(tripToDelete.id);

    const db = getDb();

    const deletedTrip = await db.collection("trips").findOne({
        id: tripToDelete.id,
    });

    expect(deletedTrip).toBeNull();
});

test("DELETE /api/trips/:tripId rejects deletion when dependencies exist", async () => {
    const admin = await signIn("tripdependencyadmin", "admin");

    const response = await admin
        .delete("/api/trips/alpine-panorama")
        .expect(409);

    expect(response.body.message).toBe(
        "Cannot delete a trip with existing bookings or schedules."
    );

    const db = getDb();

    const existingTrip = await db.collection("trips").findOne({
        id: "alpine-panorama",
    });

    expect(existingTrip).not.toBeNull();
});

    test("DELETE /api/trips/:tripId returns 404 for a missing trip", async () => {
        const admin = await signIn("tripmissingdeleteadmin", "admin");

        const response = await admin
            .delete("/api/trips/nonexistent-trip")
            .expect(404);

        expect(response.body.message).toBe("Trip not found.");
    });

    test("Trips write routes reject unauthenticated users", async () => {
        const guest = request(app);

        await guest
            .post("/api/trips")
            .send(newTrip)
            .expect(401);

        await guest
            .put("/api/trips/alpine-panorama")
            .send({ name: "Updated Name" })
            .expect(401);

        await guest
            .delete("/api/trips/alpine-panorama")
            .expect(401);
    });

    test("Trips write routes reject authenticated non-admin users", async () => {
        const customer = await signIn("tripcustomer");

        await customer
            .post("/api/trips")
            .send(newTrip)
            .expect(403);

        await customer
            .put("/api/trips/alpine-panorama")
            .send({ name: "Updated Name" })
            .expect(403);

        await customer
            .delete("/api/trips/alpine-panorama")
            .expect(403);
    });
});
