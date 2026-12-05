
import { describe, expect, test } from "vitest";
import express from "express";
import session from "express-session";
import request from "supertest";
import path from "node:path";

import adminRouter from "../src/routes/admin-routes.js";
import apiRouter from "../src/routes/api-routes.js";
import { loadSessionUser } from "../src/middleware/auth.js";

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "src/views"));

app.use(express.json());

app.use(
    session({
        secret: "trip-admin-test-secret",
        resave: false,
        saveUninitialized: false,
    })
);

app.use((req, res, next) => {
    res.locals.NODE_ENV = "test";
    next();
});

// Test-only authentication route.
app.post("/__test-login/:role", (req, res) => {
    req.session.user = {
        id: "test-user",
        displayName: "Test User",
        username: "testuser",
        email: "test@example.com",
        role: req.params.role,
    };

    res.sendStatus(200);
});

app.use(loadSessionUser);

app.use("/", adminRouter);
app.use("/api", apiRouter);

describe("Protected Trip Administration", () => {
    test("redirects unauthenticated users to login", async () => {
        await request(app)
            .get("/admin/trips")
            .expect(302)
            .expect("Location", "/login");
    });

    test("denies access to customers", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/customer")
            .expect(200);

        const response = await agent
            .get("/admin/trips")
            .expect(403);

        expect(response.text).toContain("Access Denied");
    });

    test("allows administrators to access trip management", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/admin")
            .expect(200);

        const response = await agent
            .get("/admin/trips")
            .expect(200);

        expect(response.text).toContain("Trip Administration");
        expect(response.text).toContain("All Trips");
        expect(response.text).toContain("trip-admin.js");
    });

    test("includes the Manage trips dashboard link", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/admin")
            .expect(200);

        const response = await agent
            .get("/admin")
            .expect(200);

        expect(response.text).toContain("/admin/trips");
    });

    test("rejects unauthenticated trip updates", async () => {
        await request(app)
            .put("/api/trips/test-trip")
            .send({ name: "Updated Trip" })
            .expect(401);
    });

    test("rejects unauthenticated trip deletion", async () => {
        await request(app)
            .delete("/api/trips/test-trip")
            .expect(401);
    });

    test("prevents customers from updating trips", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/customer")
            .expect(200);

        await agent
            .put("/api/trips/test-trip")
            .send({ name: "Updated Trip" })
            .expect(403);
    });

    test("prevents customers from deleting trips", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/customer")
            .expect(200);

        await agent
            .delete("/api/trips/test-trip")
            .expect(403);
    });

    test("protects administrative schedule data", async () => {
        await request(app)
            .get("/api/admin/schedules")
            .expect(401);
    });

    test("prevents customers from reassigning schedules", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/customer")
            .expect(200);

        await agent
            .put("/api/admin/schedules/1")
            .send({ tripId: "test-trip" })
            .expect(403);
    });

    test("rejects invalid trip update fields", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/admin")
            .expect(200);

        await agent
            .put("/api/trips/test-trip")
            .send({ unauthorizedField: "invalid" })
            .expect(400);
    });
});

    // Week 05: Trips Admin Pagination Tests

    test("redirects unauthenticated users from trips-admin", async () => {
        await request(app)
            .get("/trips-admin")
            .expect(302)
            .expect("Location", "/login");
    });

    test("prevents customers from accessing trips-admin", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/customer")
            .expect(200);

        await agent
            .get("/trips-admin")
            .expect(403);
    });

    test("displays pagination controls for administrators", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/admin")
            .expect(200);

        const response = await agent
            .get("/trips-admin")
            .expect(200);

        expect(response.text).toContain('id="previous-page"');
        expect(response.text).toContain('id="next-page"');
        expect(response.text).toContain('id="pagination-info"');
        expect(response.text).toContain('id="trip-results-count"');
    });

    test("returns trips using the administration page size", async () => {
        const response = await request(app)
            .get("/api/trips?page=1&limit=10")
            .expect(200);

        expect(response.body.data).toHaveLength(6);

        expect(response.body.pagination).toEqual({
            currentPage: 1,
            limit: 10,
            totalRecords: 6,
            totalPages: 1,
        });
    });

    test("returns an empty page beyond the available trips", async () => {
        const response = await request(app)
            .get("/api/trips?page=2&limit=10")
            .expect(200);

        expect(response.body.data).toEqual([]);

        expect(response.body.pagination).toEqual({
            currentPage: 2,
            limit: 10,
            totalRecords: 6,
            totalPages: 1,
        });
    });

    test("rejects an invalid pagination page number", async () => {
        await request(app)
            .get("/api/trips?page=0&limit=10")
            .expect(400);
    });

    // Week 05: Trips Admin Search and Filtering Tests

describe("Trips Admin Search and Filtering", () => {
    test("displays search and filtering controls for administrators", async () => {
        const agent = request.agent(app);

        await agent
            .post("/__test-login/admin")
            .expect(200);

        const response = await agent
            .get("/trips-admin")
            .expect(200);

        expect(response.text).toContain('id="trip-search-form"');
        expect(response.text).toContain('id="trip-search-keyword"');
        expect(response.text).toContain('id="trip-filter-region"');
        expect(response.text).toContain('id="trip-filter-season"');
        expect(response.text).toContain('id="apply-trip-filters"');
        expect(response.text).toContain('id="reset-trip-filters"');
    });

    test("returns available region and season filter options", async () => {
        const response = await request(app)
            .get("/api/trips?page=1&limit=10")
            .expect(200);

        expect(response.body.filters.regions)
            .toContain("central");

        expect(response.body.filters.seasons)
            .toContain("autumn");

        expect(response.body.filters.regions.length)
            .toBeGreaterThan(0);

        expect(response.body.filters.seasons.length)
            .toBeGreaterThan(0);
    });

    test("supports combined keyword and region filtering", async () => {
        const response = await request(app)
            .get("/api/trips")
            .query({
                page: 1,
                limit: 10,
                keyword: "Sakura",
                region: "kansai",
            })
            .expect(200);

        expect(response.body.data).toHaveLength(1);

        expect(response.body.data[0].name)
            .toBe("Sakura Valley Limited");

        expect(response.body.data[0].region)
            .toBe("kansai");

        expect(response.body.pagination.totalRecords)
            .toBe(1);
    });

    test("supports pagination of filtered search results", async () => {
        const firstPage = await request(app)
            .get("/api/trips")
            .query({
                page: 1,
                limit: 1,
                region: "central",
            })
            .expect(200);

        const secondPage = await request(app)
            .get("/api/trips")
            .query({
                page: 2,
                limit: 1,
                region: "central",
            })
            .expect(200);

        expect(firstPage.body.data).toHaveLength(1);
        expect(secondPage.body.data).toHaveLength(1);

        expect(firstPage.body.data[0].region)
            .toBe("central");

        expect(secondPage.body.data[0].region)
            .toBe("central");

        expect(firstPage.body.data[0].id)
            .not.toBe(secondPage.body.data[0].id);

        expect(firstPage.body.pagination.totalRecords)
            .toBe(2);

        expect(secondPage.body.pagination.currentPage)
            .toBe(2);

        expect(secondPage.body.pagination.totalPages)
            .toBe(2);
    });

    test("returns empty results and correct pagination for unmatched searches", async () => {
        const response = await request(app)
            .get("/api/trips")
            .query({
                page: 1,
                limit: 10,
                keyword: "xyz-no-matching-trip-123",
            })
            .expect(200);

        expect(response.body.data).toEqual([]);

        expect(response.body.pagination).toEqual({
            currentPage: 1,
            limit: 10,
            totalRecords: 0,
            totalPages: 0,
        });
    });

    test("returns all trips when search and filters are cleared", async () => {
        const response = await request(app)
            .get("/api/trips?page=1&limit=10")
            .expect(200);

        expect(response.body.data).toHaveLength(6);

        expect(response.body.pagination).toEqual({
            currentPage: 1,
            limit: 10,
            totalRecords: 6,
            totalPages: 1,
        });
    });
});
