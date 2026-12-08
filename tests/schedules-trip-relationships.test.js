
import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

describe('Schedule and Trip Relationships', () => {
  test('a seeded schedule references an existing trip', async () => {
    const schedule = await getDb()
      .collection('schedules')
      .findOne({ id: 1 });

    expect(schedule).not.toBeNull();
    expect(schedule.tripId).toBe('alpine-panorama');

    const response = await request(app)
      .get(`/api/trips/${schedule.tripId}`);

    expect(response.status).toBe(200);
    expect(response.body.trip).toEqual(
      expect.objectContaining({
        id: 'alpine-panorama',
        name: 'Alpine Panorama Express'
      })
    );
  });

  test('returns the expected schedules for Alpine Panorama', async () => {
    const response = await request(app)
      .get('/api/trips/alpine-panorama/schedules');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.schedules).toHaveLength(2);

    expect(
      response.body.schedules.map(schedule => schedule.id)
    ).toEqual([1, 2]);
  });

  test('returns the expected schedule fields and values', async () => {
    const response = await request(app)
      .get('/api/trips/alpine-panorama/schedules');

    expect(response.status).toBe(200);

    expect(response.body.schedules[0]).toEqual(
      expect.objectContaining({
        id: 1,
        tripId: 'alpine-panorama',
        departureTime: '08:30',
        arrivalTime: '13:00',
        daysOfWeek: [
          'monday',
          'tuesday',
          'wednesday',
          'thursday',
          'friday'
        ],
        status: true
      })
    );
  });

  test('excludes schedules belonging to unrelated trips', async () => {
    const response = await request(app)
      .get('/api/trips/sakura-valley/schedules');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);

    expect(
      response.body.schedules.map(schedule => schedule.id)
    ).toEqual([5, 6]);

    expect(
      response.body.schedules.every(
        schedule => schedule.tripId === 'sakura-valley'
      )
    ).toBe(true);
  });

  test('excludes inactive schedules from the selected trip', async () => {
    const inactiveSchedule = await getDb()
      .collection('schedules')
      .findOne({ id: 4 });

    expect(inactiveSchedule).toEqual(
      expect.objectContaining({
        tripId: 'coastal-breeze',
        status: false
      })
    );

    const response = await request(app)
      .get('/api/trips/coastal-breeze/schedules');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);

    expect(
      response.body.schedules.map(schedule => schedule.id)
    ).toEqual([3]);

    expect(response.body.schedules[0].status).toBe(true);
  });

  test('returns schedules ordered by departure time', async () => {
    const response = await request(app)
      .get('/api/trips/gorge-explorer/schedules');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);

    expect(
      response.body.schedules.map(
        schedule => schedule.departureTime
      )
    ).toEqual(['09:30', '12:00']);
  });

  test('returns schedules during a valid operating month', async () => {
    const trip = await getDb()
      .collection('trips')
      .findOne({ id: 'alpine-panorama' });

    expect(trip).not.toBeNull();
    expect(trip.operatingMonths.length).toBeGreaterThan(0);

    const month = trip.operatingMonths[0];

    const response = await request(app)
      .get('/api/trips/alpine-panorama/schedules')
      .query({ month });

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);

    expect(
      response.body.schedules.map(schedule => schedule.id)
    ).toEqual([1, 2]);
  });

  test('returns no schedules outside the operating months', async () => {
    const trip = await getDb()
      .collection('trips')
      .findOne({ id: 'alpine-panorama' });

    expect(trip).not.toBeNull();

    const month = Array.from(
      { length: 12 },
      (_, index) => index + 1
    ).find(value => !trip.operatingMonths.includes(value));

    expect(month).toBeDefined();

    const response = await request(app)
      .get('/api/trips/alpine-panorama/schedules')
      .query({ month });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      count: 0,
      schedules: []
    });
  });

  test.each([0, 13, 1.5, 'invalid'])(
    'returns 400 for invalid month %s',
    async month => {
      const response = await request(app)
        .get('/api/trips/alpine-panorama/schedules')
        .query({ month });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: 'Invalid month. Use a number between 1 and 12.'
      });
    }
  );

  test('returns 404 for a nonexistent trip', async () => {
    const response = await request(app)
      .get('/api/trips/trip-does-not-exist/schedules');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      message: 'Trip not found'
    });
  });
});
