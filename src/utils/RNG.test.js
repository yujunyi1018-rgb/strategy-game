import { RNG } from './RNG.js';

describe('RNG', () => {
  test('should generate predictable sequence with a given seed', () => {
    const rng = new RNG(12345);
    const num1 = rng.next();
    const num2 = rng.next();

    expect(typeof num1).toBe('number');
    expect(num1).toBeGreaterThanOrEqual(0);
    expect(num1).toBeLessThan(1);
  });

  test('should generate different sequences for different seeds', () => {
    const rng1 = new RNG(111);
    const rng2 = new RNG(222);

    expect(rng1.next()).not.toBe(rng2.next());
  });

  test('should generate identical sequences for identical seeds', () => {
    const rng1 = new RNG(42);
    const rng2 = new RNG(42);

    const sequence1 = Array.from({ length: 10 }, () => rng1.next());
    const sequence2 = Array.from({ length: 10 }, () => rng2.next());

    expect(sequence1).toEqual(sequence2);
  });

  test('nextInt returns integer within range', () => {
    const rng = new RNG(99);
    for (let i = 0; i < 100; i++) {
      const val = rng.nextInt(5, 15);
      expect(val).toBeGreaterThanOrEqual(5);
      expect(val).toBeLessThanOrEqual(15);
      expect(Number.isInteger(val)).toBe(true);
    }
  });

  test('pick returns element from array', () => {
    const rng = new RNG(77);
    const arr = ['a', 'b', 'c'];
    const picked = rng.pick(arr);
    expect(arr).toContain(picked);
  });
});
