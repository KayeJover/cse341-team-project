
import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('GET /api/trips', () => {

  test('returns a successful JSON response with all trips', async () => {
    const response = await request(app).get('/api/trips');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');

    expect(response.body).toHaveProperty('data');
    expect(response.body).toHaveProperty('pagination');
    expect(response.body).toHaveProperty('filters');

    expect(response.body.data).toBeInstanceOf(Array);
  });

  test('returns all six trips from the starter data', async () => {
    const response = await request(app).get('/api/trips');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(6);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'alpine-panorama',
          name: 'Alpine Panorama Express',
          region: 'central',
          bestSeason: 'autumn'
        }),
        expect.objectContaining({
          id: 'coastal-breeze',
          name: 'Coastal Breeze Line',
          region: 'northern',
          bestSeason: 'summer'
        }),
        expect.objectContaining({
          id: 'sakura-valley',
          name: 'Sakura Valley Limited',
          region: 'kansai',
          bestSeason: 'spring'
        })
      ])
    );
  });

  test('returns important fields for each trip', async () => {
    const response = await request(app).get('/api/trips');

    expect(response.status).toBe(200);

    for (const trip of response.body.data) {
      expect(trip).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          name: expect.any(String),
          description: expect.any(String),
          region: expect.any(String),
          startStation: expect.any(String),
          endStation: expect.any(String),
          duration: expect.any(String),
          distance: expect.any(Number),
          highlights: expect.any(Array),
          bestSeason: expect.any(String),
          operatingMonths: expect.any(Array)
        })
      );
    }
  });

  test('returns pagination metadata with default values', async () => {
    const response = await request(app).get('/api/trips');

    expect(response.status).toBe(200);

    expect(response.body.pagination).toEqual({
      currentPage: 1,
      limit: 10,
      totalRecords: 6,
      totalPages: 1
    });
  });

  test('returns available region and season filters', async () => {
    const response = await request(app).get('/api/trips');

    expect(response.status).toBe(200);

    expect(response.body.filters.regions).toEqual(
      expect.arrayContaining([
        'central',
        'northern',
        'kansai',
        'hokkaido'
      ])
    );

    expect(response.body.filters.seasons).toEqual(
      expect.arrayContaining([
        'autumn',
        'summer',
        'spring',
        'winter'
      ])
    );
  });

});

describe('GET /api/trips/:tripId', () => {

  test('returns an individual trip by ID', async () => {
    const response = await request(app)
      .get('/api/trips/alpine-panorama');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');

    expect(response.body).toHaveProperty('trip');

    expect(response.body.trip).toEqual(
      expect.objectContaining({
        id: 'alpine-panorama',
        name: 'Alpine Panorama Express',
        description: 'Journey through the Japanese Alps with stunning mountain views and traditional villages.',
        region: 'central',
        startStation: 'nagoya',
        endStation: 'toyama',
        duration: '4.5 hours',
        distance: 180,
        bestSeason: 'autumn',
        operatingMonths: expect.arrayContaining([4, 5, 6, 7, 8, 9, 10, 11])
      })
    );
  });

  test('returns the correct trip when requesting another trip ID', async () => {
    const response = await request(app)
      .get('/api/trips/winter-wetlands');

    expect(response.status).toBe(200);

    expect(response.body.trip).toEqual(
      expect.objectContaining({
        id: 'winter-wetlands',
        name: 'Winter Wetlands Steam Train',
        region: 'hokkaido',
        bestSeason: 'winter'
      })
    );
  });

  test('returns 404 when the trip ID does not exist', async () => {
    const response = await request(app)
      .get('/api/trips/nonexistent-trip');

    expect(response.status).toBe(404);

    expect(response.body).toEqual({
      message: 'Trip not found'
    });
  });

});
