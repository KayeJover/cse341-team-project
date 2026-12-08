
import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('GET /api/schedules', () => {
  test('returns a successful JSON response', async () => {
    const response = await request(app).get('/api/schedules');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body.schedules).toBeInstanceOf(Array);
  });

  test('returns all 14 seeded schedules', async () => {
    const response = await request(app).get('/api/schedules');

    expect(response.status).toBe(200);
    expect(response.body.schedules).toHaveLength(14);

    const ids = response.body.schedules.map((schedule) => schedule.id);

    expect(ids).toEqual(
      expect.arrayContaining([
        1, 2, 3, 4, 5, 6, 7,
        8, 9, 10, 11, 12, 13, 14
      ])
    );
  });

  test('returns schedules with the expected fields', async () => {
    const response = await request(app).get('/api/schedules');

    expect(response.status).toBe(200);

    for (const schedule of response.body.schedules) {
      expect(schedule).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          tripId: expect.any(String),
          departureTime: expect.any(String),
          arrivalTime: expect.any(String),
          daysOfWeek: expect.any(Array),
          status: expect.any(Boolean)
        })
      );
    }
  });

  test('returns the expected seeded schedule details', async () => {
    const response = await request(app).get('/api/schedules');

    expect(response.status).toBe(200);

    expect(response.body.schedules).toEqual(
      expect.arrayContaining([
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
      ])
    );
  });
});

describe('GET /api/schedules/:scheduleId', () => {
  test('returns an individual schedule by ID', async () => {
    const response = await request(app).get('/api/schedules/1');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('schedule');

    expect(response.body.schedule).toEqual(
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

  test('returns 404 when the schedule does not exist', async () => {
    const response = await request(app).get('/api/schedules/99999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      message: 'Schedule not found'
    });
  });
});

describe('Schedule ID validation', () => {
  test.each(['abc', '0', '-1', '1.5'])(
    'returns 400 for invalid schedule ID %s',
    async (scheduleId) => {
      const response = await request(app)
        .get(`/api/schedules/${scheduleId}`);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: 'Invalid schedule ID'
      });
    }
  );
});
