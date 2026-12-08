/**
 * java.util.Random as Java 8 implements it: a 48-bit linear congruential generator. Only what the ADL code
 * reaches is here: `new Random()` and `nextInt()`, both used once, in Children.getValue. The seeded
 * constructor is the one `new Random()` delegates to, so it is here too and is what the JDK oracle tests
 * (jdk-oracle "random": the same seed gives the same ints).
 *
 * `new Random()` seeds itself from seedUniquifier() ^ System.nanoTime(), as Java does: the uniquifier is
 * a process-wide 64-bit value multiplied by a constant on every construction (jdk-oracle
 * "seedUniquifier" checks the constant and the starting value against the JVM's), and the nanoTime part
 * is the host's monotonic clock. That clock is an input from the environment in both languages, so two
 * runs, Java or TypeScript, shuffle differently; the call replay compares such output without its order
 * (translation-conventions.md section 6).
 */

const MULTIPLIER = 0x5deece66dn;
const ADDEND = 0xbn;
const MASK = (1n << 48n) - 1n;

/** Random.seedUniquifier's starting value and multiplier (an AtomicLong in Java; one value per process here). */
export const SEED_UNIQUIFIER_START = 8682522807148012n;
export const SEED_UNIQUIFIER_MULTIPLIER = 181783497276652981n;
let seedUniquifierValue = SEED_UNIQUIFIER_START;

/** One step of Random.seedUniquifier(): current * 181783497276652981 in 64-bit arithmetic. */
export function seedUniquifierStep(current: bigint): bigint {
  return BigInt.asIntN(64, current * SEED_UNIQUIFIER_MULTIPLIER);
}

function seedUniquifier(): bigint {
  seedUniquifierValue = seedUniquifierStep(seedUniquifierValue);
  return seedUniquifierValue;
}

/** System.nanoTime(): the host's monotonic clock in nanoseconds, as a long. */
function nanoTime(): bigint {
  return BigInt.asIntN(64, process.hrtime.bigint());
}

export class JavaRandom {
  private seed: bigint;

  /** new Random(): seedUniquifier() ^ System.nanoTime(). */
  constructor();
  /** new Random(long seed). */
  constructor(seed: bigint);
  constructor(seed?: bigint) {
    const s = seed === undefined ? seedUniquifier() ^ nanoTime() : BigInt.asIntN(64, seed);
    // initialScramble: (seed ^ multiplier) & mask.
    this.seed = (s ^ MULTIPLIER) & MASK;
  }

  /** next(bits): seed = (seed * multiplier + addend) & mask; the top `bits` of the 48, as an int. */
  protected next(bits: number): number {
    this.seed = (this.seed * MULTIPLIER + ADDEND) & MASK;
    return Number(BigInt.asIntN(32, this.seed >> BigInt(48 - bits)));
  }

  /** nextInt(): next(32), any int. */
  nextInt(): number {
    return this.next(32);
  }
}
