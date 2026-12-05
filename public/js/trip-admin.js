
const tripList = document.querySelector("#admin-trips-list");
const message = document.querySelector("#trip-admin-message");
const editor = document.querySelector("#trip-editor");
const editForm = document.querySelector("#trip-edit-form");
const scheduleForm = document.querySelector("#schedule-assignment-form");



const searchForm = document.querySelector(
    "#trip-search-form"
);

const keywordInput = document.querySelector(
    "#trip-search-keyword"
);

const regionFilter = document.querySelector(
    "#trip-filter-region"
);

const seasonFilter = document.querySelector(
    "#trip-filter-season"
);

const resetFiltersButton = document.querySelector(
    "#reset-trip-filters"
);

let activeFilters = {
    keyword: "",
    region: "",
    season: "",
};

const trips = new Map();
const tripNames = new Map();

let stations = [];
let schedules = [];
let busy = false;

const PAGE_SIZE = 10;

let currentPage = 1;
let totalPages = 0;
let totalRecords = 0;

const previousPageButton = document.querySelector("#previous-page");
const nextPageButton = document.querySelector("#next-page");
const paginationInfo = document.querySelector("#pagination-info");
const tripResultsCount = document.querySelector("#trip-results-count");

/**
 * Display feedback to the administrator.
 */
function showMessage(text, isError = false) {
    message.textContent = text;
    message.setAttribute(
        "role",
        isError ? "alert" : "status"
    );
}

/**
 * Make an API request and handle unsuccessful responses.
 */

async function requestJson(url, options = {}) {
    const response = await fetch(url, options);

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(
            data.message ||
            data.error ||
            `Request failed (${response.status}).`
        );
    }

    return data;
}

/**
 * Prevent duplicate operations while requests are pending.
 */
function setBusy(value) {
    busy = value;

    document.querySelectorAll(
        "#admin-trips-list button, " +
        "#trip-edit-form button, " +
        "#schedule-assignment-form button, " +
        "#reload-trips" +
        "#trip-search-form button, " +
        "#trip-search-form input, " +
        "#trip-search-form select"
    ).forEach((element) => {
        element.disabled = value;
    });
     updatePaginationControls();
}


/**
 * Retrieve a page of trips using active search and filters.
 */
async function fetchTripsPage(page = 1) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
    });

    for (const [key, value] of Object.entries(activeFilters)) {
        if (value) {
            params.set(key, value);
        }
    }

    const result = await requestJson(
        `/api/trips?${params.toString()}`
    );

    if (
        !Array.isArray(result.data) ||
        !result.pagination
    ) {
        throw new Error(
            "Invalid trip pagination data received."
        );
    }

    return result;
}

/**
 * Update pagination buttons and record information.
 */
function updatePaginationControls() {
    previousPageButton.disabled =
        busy || currentPage <= 1;

    nextPageButton.disabled =
        busy || currentPage >= totalPages;

    paginationInfo.textContent =
        totalRecords === 0
            ? "Page 0 of 0"
            : `Page ${currentPage} of ${totalPages}`;

    if (totalRecords === 0) {
        tripResultsCount.textContent = "No trips found.";
        return;
    }

    const firstRecord =
        (currentPage - 1) * PAGE_SIZE + 1;

    const lastRecord = Math.min(
        firstRecord + trips.size - 1,
        totalRecords
    );

    tripResultsCount.textContent =
        `Showing ${firstRecord}–${lastRecord} of ${totalRecords} trips`;
}

/**
 * Create a text element without inserting unsafe HTML.
 */
function createTextElement(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
}

/**
 * Display the current trip list.
 */
function renderTrips() {
    tripList.replaceChildren();

    if (trips.size === 0) {
        tripList.append(
            createTextElement("p", "No trips found.")
        );

        return;
    }

    const grid = document.createElement("div");
    grid.className = "routes-grid";

    for (const trip of trips.values()) {
        const card = document.createElement("article");
        card.className = "trip-admin-card";

        const heading = createTextElement("h3", trip.name);

        const region = createTextElement(
            "p",
            `Region: ${trip.region}`
        );

        const start = stations.find(
            (station) => station.id === trip.startStation
        );

        const end = stations.find(
            (station) => station.id === trip.endStation
        );

        const route = createTextElement(
            "p",
            `${start?.name ?? trip.startStation} to ` +
            `${end?.name ?? trip.endStation}`
        );

        const duration = createTextElement(
            "p",
            `Duration: ${trip.duration}`
        );

        const assignedSchedules = schedules.filter(
            (schedule) => schedule.tripId === trip.id
        );

        const scheduleCount = createTextElement(
            "p",
            `Schedules: ${assignedSchedules.length}`
        );

        const editButton = createTextElement(
            "button",
            "Edit"
        );

        editButton.type = "button";
        editButton.dataset.action = "edit";
        editButton.dataset.tripId = trip.id;
        editButton.disabled = busy;

        const deleteButton = createTextElement(
            "button",
            "Delete"
        );

        deleteButton.type = "button";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.tripId = trip.id;
        deleteButton.disabled = busy;

        card.append(
            heading,
            region,
            route,
            duration,
            scheduleCount,
            editButton,
            deleteButton
        );

        grid.append(card);
    }

    tripList.append(grid);
}

/**
 * Populate a filter dropdown while preserving its selection.
 */
function populateFilterOptions(
    select,
    values,
    defaultLabel,
    selectedValue
) {
    select.replaceChildren();

    select.add(new Option(defaultLabel, ""));

    for (const value of values) {
        select.add(new Option(value, value));
    }

    select.value = selectedValue;
}


/**
 * Populate region and season filters from the API.
 */
function updateFilterOptions(filters) {
    if (!filters) {
        return;
    }

    populateFilterOptions(
        regionFilter,
        filters.regions ?? [],
        "All Regions",
        activeFilters.region
    );

    populateFilterOptions(
        seasonFilter,
        filters.seasons ?? [],
        "All Seasons",
        activeFilters.season
    );
}


/**
 * Retrieve the requested page, stations and schedules.
 */
async function refreshData(page = currentPage) {
    const [initialTripData, stationData, scheduleData] =
    await Promise.all([
        fetchTripsPage(page),
        requestJson("/api/stations"),
        requestJson("/api/admin/schedules"),
    ]);
    
   let tripData = initialTripData;

    if (
        !Array.isArray(stationData.stations) ||
        !Array.isArray(scheduleData.schedules)
    ) {
        throw new Error("Invalid station or schedule data.");
    }

    // Return to the last available page if records
    // have been deleted from the current page.
    const lastPage = Math.max(
        1,
        tripData.pagination.totalPages
    );

    if (page > lastPage) {
        tripData = await fetchTripsPage(lastPage);
    }

    currentPage = tripData.pagination.currentPage;
    totalPages = tripData.pagination.totalPages;
    totalRecords = tripData.pagination.totalRecords;

    trips.clear();

    for (const trip of tripData.data) {
    trips.set(trip.id, trip);
    tripNames.set(trip.id, trip.name);
}

    stations = stationData.stations;
    schedules = scheduleData.schedules;

    updateFilterOptions(tripData.filters);
    renderTrips();
    updatePaginationControls();
}


/**
 * Load the requested page of trips.
 */
async function loadData(page = currentPage) {
    if (busy) {
        return false;
    }

    setBusy(true);
    showMessage("Loading trips...");

    try {
        await refreshData(page);

        editor.hidden = true;

        showMessage(
            trips.size === 0
                ? "No matching trips found."
                : `${trips.size} trip(s) loaded successfully.`
        );

        return true;
    } catch (error) {
        showMessage(error.message, true);
        return false;
    } finally {
        setBusy(false);
    }
}

/**
 * Populate station dropdowns with existing stations.
 */
function populateStationOptions(select, selectedId) {
    select.replaceChildren();

    const placeholder = new Option(
        "Select a station",
        ""
    );

    select.add(placeholder);

    for (const station of stations) {
        select.add(
            new Option(station.name, station.id)
        );
    }

    select.value = selectedId;
}

/**
 * Retrieve names of trips referenced by existing schedules.
 */
async function loadScheduleTripNames() {
    const missingIds = [
        ...new Set(
            schedules
                .map((schedule) => schedule.tripId)
                .filter(
                    (tripId) =>
                        tripId && !tripNames.has(tripId)
                )
        ),
    ];

    await Promise.all(
        missingIds.map(async (tripId) => {
            try {
                const result = await requestJson(
                    `/api/trips/${encodeURIComponent(tripId)}`
                );

                const trip = result.trip ?? result;

                if (trip.name) {
                    tripNames.set(tripId, trip.name);
                }
            } catch {
                // Use the trip ID if its name is unavailable.
            }
        })
    );
}

/**
 * Display schedules assigned to the selected trip.
 */
function renderSchedules(tripId) {
    const current = document.querySelector(
        "#current-trip-schedules"
    );

    const select = document.querySelector(
        "#existing-schedule"
    );

    current.replaceChildren();
    select.replaceChildren();

    select.add(
        new Option("Select a schedule", "")
    );

    const assigned = schedules.filter(
        (schedule) => schedule.tripId === tripId
    );

    if (assigned.length === 0) {
        current.append(
            createTextElement(
                "p",
                "No schedules assigned to this trip."
            )
        );
    } else {
        const list = document.createElement("ul");

        for (const schedule of assigned) {
            const status = schedule.status
                ? "Active"
                : "Inactive";

            list.append(
                createTextElement(
                    "li",
                    `Schedule ${schedule.id}: ` +
                    `${schedule.departureTime} - ` +
                    `${schedule.arrivalTime} (${status})`
                )
            );
        }

        current.append(list);
    }

    for (const schedule of schedules) {
        if (schedule.tripId === tripId) {
            continue;
        }

        const sourceTripName = tripNames.get(schedule.tripId);

        const label =
    `Schedule ${schedule.id}: ` +
    `${schedule.departureTime} - ` +
    `${schedule.arrivalTime} | ` +
    `${sourceTripName ?? schedule.tripId}`;

        select.add(
            new Option(label, String(schedule.id))
        );
    }
}

/**
 * Open the editing form for an existing trip.
 */
async function openEditor(tripId) {
    const trip = trips.get(tripId);

    if (!trip) {
        showMessage("Trip not found.", true);
        return;
    }

    document.querySelector("#trip-id").value = trip.id;

    document.querySelector("#trip-name").value =
        trip.name;

    document.querySelector("#trip-description").value =
        trip.description;

    document.querySelector("#trip-region").value =
        trip.region;

    document.querySelector("#trip-duration").value =
        trip.duration;

    document.querySelector("#trip-distance").value =
        trip.distance;

    document.querySelector("#trip-highlights").value =
        (trip.highlights ?? []).join(", ");

    document.querySelector("#trip-best-season").value =
        trip.bestSeason;

    document.querySelector("#trip-operating-months").value =
        (trip.operatingMonths ?? []).join(", ");

    document.querySelector("#trip-image-url").value =
        trip.imageUrl ?? "";

    populateStationOptions(
        document.querySelector("#trip-start-station"),
        trip.startStation
    );

    populateStationOptions(
        document.querySelector("#trip-end-station"),
        trip.endStation
    );

    setBusy(true);

try {
    await loadScheduleTripNames();
    renderSchedules(tripId);
} finally {
    setBusy(false);
}

    editor.hidden = false;

    editor.scrollIntoView({
        behavior: "smooth",
    });

    document.querySelector("#trip-name").focus();
}

/**
 * Read a text value from the editing form.
 */
function readValue(selector) {
    return document.querySelector(selector).value.trim();
}

/**
 * Save changes to an existing trip.
 */
async function saveTrip(event) {
    event.preventDefault();

    if (busy) {
        return;
    }

    const tripId = readValue("#trip-id");

    const months = readValue("#trip-operating-months")
        .split(",")
        .map((month) => Number(month.trim()));

    if (
        months.some(
            (month) =>
                !Number.isInteger(month) ||
                month < 1 ||
                month > 12
        )
    ) {
        showMessage(
            "Operating months must be integers from 1 to 12.",
            true
        );

        return;
    }

    const updates = {
        name: readValue("#trip-name"),
        description: readValue("#trip-description"),
        region: readValue("#trip-region"),
        startStation: readValue("#trip-start-station"),
        endStation: readValue("#trip-end-station"),
        duration: readValue("#trip-duration"),
        distance: Number(readValue("#trip-distance")),
        highlights: readValue("#trip-highlights")
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        bestSeason: readValue("#trip-best-season"),
        operatingMonths: months,
        imageUrl: readValue("#trip-image-url"),
    };

    setBusy(true);

    try {
        await requestJson(
            `/api/trips/${encodeURIComponent(tripId)}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(updates),
            }
        );

        editor.hidden = true;

try {
    await refreshData(currentPage);
    showMessage("Trip updated successfully.");
} catch (error) {
    showMessage(
        `Trip updated, but refreshing failed: ${error.message}`,
        true
    );
}

    } catch (error) {
        showMessage(error.message, true);
    } finally {
        setBusy(false);
    }
}

/**
 * Delete a trip after administrator confirmation.
 */
async function deleteTrip(tripId) {
    const trip = trips.get(tripId);

    if (!trip || busy) {
        return;
    }

    const confirmed = window.confirm(
        `Are you sure you want to delete "${trip.name}"?`
    );

    if (!confirmed) {
        return;
    }

    setBusy(true);

    try {
        await requestJson(
            `/api/trips/${encodeURIComponent(tripId)}`,
            {
                method: "DELETE",
            }
        );

editor.hidden = true;

try {
    await refreshData(currentPage);
    showMessage("Trip deleted successfully.");
} catch (error) {
    showMessage(
        `Trip deleted, but refreshing failed: ${error.message}`,
        true
    );
}

    } catch (error) {
        showMessage(error.message, true);
    } finally {
        setBusy(false);
    }
}

/**
 * Assign an existing schedule to the selected trip.
 */
async function assignSchedule(event) {
    event.preventDefault();

    if (busy) {
        return;
    }

    const tripId = readValue("#trip-id");

    const scheduleId = Number(
        readValue("#existing-schedule")
    );

    if (
        !Number.isInteger(scheduleId) ||
        scheduleId < 1
    ) {
        showMessage("Select a valid schedule.", true);
        return;
    }

    const confirmed = window.confirm(
        "Move this existing schedule to the selected trip?"
    );

    if (!confirmed) {
        return;
    }

    setBusy(true);

    try {
        const result = await requestJson(
            `/api/admin/schedules/${scheduleId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ tripId }),
            }
        );

        schedules = schedules.map((schedule) =>
            schedule.id === scheduleId
                ? result.schedule
                : schedule
        );

        renderTrips();
        renderSchedules(tripId);

        showMessage(
            "Schedule reassigned successfully."
        );
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        setBusy(false);
    }
}

/**
 * Handle Edit and Delete buttons through event delegation.
 */
tripList.addEventListener("click", (event) => {
    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button || busy) {
        return;
    }

    const { action, tripId } = button.dataset;

    if (action === "edit") {
        openEditor(tripId);
    }

    if (action === "delete") {
        deleteTrip(tripId);
    }
});

editForm.addEventListener("submit", saveTrip);

scheduleForm.addEventListener(
    "submit",
    assignSchedule
);

document.querySelector("#cancel-edit")
    .addEventListener("click", () => {
        editor.hidden = true;
        showMessage("Editing cancelled.");
    });

document.querySelector("#reload-trips")
    .addEventListener("click", () => {
        loadData(currentPage);
    });

previousPageButton.addEventListener("click", () => {
    if (!busy && currentPage > 1) {
        loadData(currentPage - 1);
    }
});

nextPageButton.addEventListener("click", () => {
    if (!busy && currentPage < totalPages) {
        loadData(currentPage + 1);
    }
});

/**
 * Apply keyword search and selected filters.
 */
searchForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (busy) {
        return;
    }

    const previousFilters = activeFilters;

    activeFilters = {
        keyword: keywordInput.value.trim(),
        region: regionFilter.value,
        season: seasonFilter.value,
    };

    if (!(await loadData(1))) {
        activeFilters = previousFilters;
        restoreFilterInputs();
    }
});

/**
 * Restore filter inputs to the active criteria.
 */
function restoreFilterInputs() {
    keywordInput.value = activeFilters.keyword;
    regionFilter.value = activeFilters.region;
    seasonFilter.value = activeFilters.season;
}

/**
 * Clear search and filter criteria.
 */
resetFiltersButton.addEventListener("click", async () => {
    if (busy) {
        return;
    }

    const previousFilters = activeFilters;

    activeFilters = {
        keyword: "",
        region: "",
        season: "",
    };

    restoreFilterInputs();

    if (!(await loadData(1))) {
        activeFilters = previousFilters;
        restoreFilterInputs();
    }
});

loadData(1);
