// Feature: todo-life-dashboard, Property 1: Greeting coverage is exhaustive and partition-complete
// Validates: Requirements 1.3, 1.4, 1.5, 1.6

import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { getGreeting } from '../../js/app.js';

const VALID_GREETINGS = ['Good Morning', 'Good Afternoon', 'Good Evening', 'Good Night'];

describe('Property 1: Greeting Exhaustive Coverage', () => {
  it('returns one of the four valid greeting strings for every hour 0–23', () => {
    // **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 23 }), (hour) => {
        const greeting = getGreeting(hour);
        return VALID_GREETINGS.includes(greeting);
      }),
      { numRuns: 100 }
    );
  });

  it('maps each hour to the correct time-of-day partition', () => {
    // **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    // Partition rules:
    //   05–11 → "Good Morning"
    //   12–17 → "Good Afternoon"
    //   18–21 → "Good Evening"
    //   22–23, 00–04 → "Good Night"
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 23 }), (hour) => {
        const greeting = getGreeting(hour);

        if (hour >= 5 && hour <= 11) {
          return greeting === 'Good Morning';
        }
        if (hour >= 12 && hour <= 17) {
          return greeting === 'Good Afternoon';
        }
        if (hour >= 18 && hour <= 21) {
          return greeting === 'Good Evening';
        }
        // hours 22, 23, 0, 1, 2, 3, 4
        return greeting === 'Good Night';
      }),
      { numRuns: 100 }
    );
  });
});
