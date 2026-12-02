
import { describe, expect, test } from "vitest";
import request from "supertest";
import app from "../app.js";

describe("GET /api/trips pagination and search", () => {
    test("returns the first page of trips", async () => {
        const response = await request(app)
            .get("/api/trips?page=1&limit=3");

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(3);

        const tripIds = response.body.data.map((trip) => trip.id);

        expect(tripIds).toEqual([
            "alpine-panorama",
            "coastal-breeze",
            "sakura-valley",
        ]);

        expect(response.body.pagination).toEqual({
            currentPage: 1,
            limit: 3,
            totalRecords: 6,
            totalPages: 2,
        });
    });

    test("returns the second page of trips", async () => {
        const response = await request(app)
            .get("/api/trips?page=2&limit=3");

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(3);

        const tripIds = response.body.data.map((trip) => trip.id);

        expect(tripIds).toEqual([
            "gorge-explorer",
            "winter-wetlands",
            "romantic-gorge",
        ]);

        expect(response.body.pagination).toEqual({
            currentPage: 2,
            limit: 3,
            totalRecords: 6,
            totalPages: 2,
        });
    });

    test("filters trips by region", async () => {
        const response = await request(app)
            .get("/api/trips?region=central");

        expect(response.status).toBe(200);

        expect(response.body.data).toHaveLength(2);

        expect(
            response.body.data.every((trip) => trip.region === "central")
        ).toBe(true);

        expect(response.body.pagination.totalRecords).toBe(2);
    });

    test("filters trips by season", async () => {
        const response = await request(app)
            .get("/api/trips?season=autumn");

        expect(response.status).toBe(200);

        expect(response.body.data).toHaveLength(3);

        expect(
            response.body.data.every((trip) => trip.bestSeason === "autumn")
        ).toBe(true);

        expect(response.body.pagination.totalRecords).toBe(3);
    });

    test("searches trips by name using a keyword", async () => {
        const response = await request(app)
            .get("/api/trips?keyword=Sakura");

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(1);

        expect(response.body.data[0]).toEqual(
            expect.objectContaining({
                id: "sakura-valley",
                name: "Sakura Valley Limited",
            })
        );
    });

    test("searches trips by description using a keyword", async () => {
        const response = await request(app)
            .get("/api/trips?keyword=cherry%20blossom");

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(1);

        expect(response.body.data[0].id).toBe("sakura-valley");
    });

    test("returns an empty array when no trips match the search", async () => {
        const response = await request(app)
            .get("/api/trips?keyword=no-matching-trip");

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);

        expect(response.body.pagination).toEqual({
            currentPage: 1,
            limit: 10,
            totalRecords: 0,
            totalPages: 0,
        });
    });

    test("returns a partial page when fewer trips remain", async () => {
        const response = await request(app)
            .get("/api/trips?page=2&limit=4");

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(2);

        expect(response.body.pagination).toEqual({
            currentPage: 2,
            limit: 4,
            totalRecords: 6,
            totalPages: 2,
        });
    });
});

