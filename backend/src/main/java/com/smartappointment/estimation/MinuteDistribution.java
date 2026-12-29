package com.smartappointment.estimation;

import java.util.Arrays;

/**
 * The probability of every whole number of minutes. The day of a staff member is followed with
 * these instead of single numbers, so that the estimate knows a service can end early or late.
 */
final class MinuteDistribution {

  /** Longer times are this unlikely and are counted at the last minute kept. */
  private static final double IGNORED_TAIL = 1e-4;

  private static final double MIDDLE_OF_A_MINUTE = 0.5;

  private final double[] probabilities;

  private MinuteDistribution(double[] probabilities) {
    this.probabilities = withoutTail(probabilities);
  }

  /** Exactly zero minutes. */
  static MinuteDistribution zero() {
    return new MinuteDistribution(new double[] {1});
  }

  /**
   * The density at the middle of each minute, shared by the two whole minutes around it, which
   * keeps the mean.
   */
  static MinuteDistribution ofService(DurationDistribution duration, double meanMinutes) {
    int minutes = (int) Math.ceil(meanMinutes * -Math.log(IGNORED_TAIL)) + 1;
    double[] probabilities = new double[minutes + 1];
    double total = 0;
    for (int minute = 0; minute < minutes; minute++) {
      double density = duration.density(minute + MIDDLE_OF_A_MINUTE);
      probabilities[minute] += density / 2;
      probabilities[minute + 1] += density / 2;
      total += density;
    }
    for (int minute = 0; minute <= minutes; minute++) {
      probabilities[minute] /= total;
    }
    return new MinuteDistribution(probabilities);
  }

  /**
   * The mean of {@code max(0, time - minute)}: how long someone who comes at {@code minute} waits.
   */
  double meanTimeAfter(int minute) {
    double mean = 0;
    for (int time = Math.max(0, minute + 1); time < probabilities.length; time++) {
      mean += probabilities[time] * (time - minute);
    }
    return mean;
  }

  /**
   * What is left of a time that has already lasted {@code minutes}: the longer times, weighted as
   * before. Zero when no longer time is possible.
   */
  MinuteDistribution remainingAfter(int minutes) {
    if (minutes <= 0) {
      return this;
    }
    if (minutes >= probabilities.length - 1) {
      return zero();
    }
    double[] remaining = Arrays.copyOfRange(probabilities, minutes, probabilities.length);
    remaining[0] = 0;
    double total = Arrays.stream(remaining).sum();
    return new MinuteDistribution(
        Arrays.stream(remaining).map(probability -> probability / total).toArray());
  }

  /** {@code max(time, minute)}. */
  MinuteDistribution notBefore(int minute) {
    if (minute <= 0) {
      return this;
    }
    double[] later = new double[Math.max(probabilities.length, minute + 1)];
    for (int time = 0; time < probabilities.length; time++) {
      later[Math.max(time, minute)] += probabilities[time];
    }
    return new MinuteDistribution(later);
  }

  /** The sum of two independent times. */
  MinuteDistribution plus(MinuteDistribution other) {
    double[] sum = new double[probabilities.length + other.probabilities.length - 1];
    for (int time = 0; time < probabilities.length; time++) {
      double probability = probabilities[time];
      if (probability > 0) {
        for (int added = 0; added < other.probabilities.length; added++) {
          sum[time + added] += probability * other.probabilities[added];
        }
      }
    }
    return new MinuteDistribution(sum);
  }

  /** This time with probability {@code share}, the other one otherwise. */
  MinuteDistribution mixedWith(MinuteDistribution other, double share) {
    double[] mixed = new double[Math.max(probabilities.length, other.probabilities.length)];
    for (int time = 0; time < probabilities.length; time++) {
      mixed[time] += share * probabilities[time];
    }
    for (int time = 0; time < other.probabilities.length; time++) {
      mixed[time] += (1 - share) * other.probabilities[time];
    }
    return new MinuteDistribution(mixed);
  }

  private static double[] withoutTail(double[] probabilities) {
    int last = probabilities.length - 1;
    double tail = 0;
    while (last > 0 && tail + probabilities[last] < IGNORED_TAIL) {
      tail += probabilities[last];
      last--;
    }
    double[] kept = Arrays.copyOf(probabilities, last + 1);
    kept[last] += tail;
    return kept;
  }
}
