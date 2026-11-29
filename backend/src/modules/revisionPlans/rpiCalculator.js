import { getSurahMetadata } from '../../common/utils/quranMetadata.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const MAX_NORMALIZED_MISTAKES = 20;

const roundTwo = (value) => {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Number(value.toFixed(2));
};

export const classifyRpiPriority = (priorityIndex) => {
  if (priorityIndex >= 30) return 'CRITICAL';
  if (priorityIndex >= 15) return 'MODERATE';
  return 'STABLE';
};

/**
 * Pure SRP calculation helper for the Smart Revision Engine (RPI).
 * Combines:
 *  - Recency decay: daysSinceReview * 1.5
 *  - Performance deficit: (10 - avgScore) * 2.5 + (10 - avgTajweedScore) * 1.5
 *  - Normalized mistake pressure: min(avgMistakes, 20) * 2.0
 * Gracefully returns an empty array if no valid verified records exist (never NaN).
 */
export const calculateRpiItems = (
  progressRecords = [],
  { maxItems = 5, referenceDate = new Date() } = {}
) => {
  if (!Array.isArray(progressRecords) || progressRecords.length === 0) {
    return [];
  }

  const limit = Number.isInteger(maxItems) && maxItems > 0 ? maxItems : 5;
  const refMs =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate.getTime()
      : Date.now();

  const groupedBySurah = new Map();

  for (const rec of progressRecords) {
    if (!rec || rec.verificationStatus === 'PENDING_MONITOR') {
      continue;
    }

    const surah = Number(rec.surah);
    const meta = getSurahMetadata(surah);
    if (!meta) {
      continue;
    }

    const startAyah = Math.max(1, Math.min(meta.totalAyahs, Number(rec.startAyah) || 1));
    const endAyah = Math.max(startAyah, Math.min(meta.totalAyahs, Number(rec.endAyah) || startAyah));
    const score = Number(rec.score);
    if (!Number.isFinite(score)) {
      continue;
    }

    if (!groupedBySurah.has(surah)) {
      groupedBySurah.set(surah, {
        surah,
        meta,
        minStartAyah: startAyah,
        maxEndAyah: endAyah,
        count: 0,
        scoreSum: 0,
        tajweedSum: 0,
        tajweedCount: 0,
        totalMistakes: 0,
        lastReviewedMs: 0,
      });
    }

    const bucket = groupedBySurah.get(surah);
    bucket.minStartAyah = Math.min(bucket.minStartAyah, startAyah);
    bucket.maxEndAyah = Math.max(bucket.maxEndAyah, endAyah);
    bucket.count += 1;
    bucket.scoreSum += Math.min(10, Math.max(0, score));

    const tajweed = Number(rec.tajweedScore);
    if (rec.tajweedScore != null && Number.isFinite(tajweed)) {
      bucket.tajweedSum += Math.min(10, Math.max(0, tajweed));
      bucket.tajweedCount += 1;
    }

    const mistakes = Number(rec.mistakeCount);
    if (Number.isFinite(mistakes) && mistakes > 0) {
      bucket.totalMistakes += mistakes;
    }

    const recTimestamp = new Date(rec.createdAt || rec.updatedAt || refMs).getTime();
    if (Number.isFinite(recTimestamp) && recTimestamp > bucket.lastReviewedMs) {
      bucket.lastReviewedMs = recTimestamp;
    }
  }

  if (groupedBySurah.size === 0) {
    return [];
  }

  const rankedItems = [...groupedBySurah.values()]
    .map((bucket) => {
      const avgScore = bucket.scoreSum / bucket.count;
      const avgTajweedScore =
        bucket.tajweedCount > 0 ? bucket.tajweedSum / bucket.tajweedCount : avgScore;
      const avgMistakes = bucket.totalMistakes / bucket.count;
      const daysSinceReview =
        bucket.lastReviewedMs > 0 ? Math.max(0, (refMs - bucket.lastReviewedMs) / MS_PER_DAY) : 0;

      const recencyDecay = daysSinceReview * 1.5;
      const performanceDeficit =
        Math.max(0, 10 - avgScore) * 2.5 + Math.max(0, 10 - avgTajweedScore) * 1.5;
      const mistakePressure = Math.min(avgMistakes, MAX_NORMALIZED_MISTAKES) * 2.0;

      const priorityIndex = roundTwo(recencyDecay + performanceDeficit + mistakePressure);

      return {
        surah: bucket.surah,
        surahName: bucket.meta.englishName,
        arabicName: bucket.meta.arabicName,
        startAyah: bucket.minStartAyah,
        endAyah: bucket.maxEndAyah,
        priorityIndex,
        priority: classifyRpiPriority(priorityIndex),
        isCompleted: false,
        metrics: {
          daysSinceReview: roundTwo(daysSinceReview),
          avgScore: roundTwo(avgScore),
          avgTajweedScore: roundTwo(avgTajweedScore),
          totalMistakes: bucket.totalMistakes,
          avgMistakes: roundTwo(avgMistakes),
        },
      };
    })
    .sort((a, b) => b.priorityIndex - a.priorityIndex || a.surah - b.surah)
    .slice(0, limit);

  return rankedItems;
};

export default calculateRpiItems;
