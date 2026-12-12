/** groomerId -> { average, count } over reviews with a valid 1..5 rating. */
export function ratingsByGroomer(reviews = []) {
  const totals = new Map();
  for (const review of reviews) {
    const rating = Number(review.rating);
    if (!(rating >= 1 && rating <= 5)) continue;
    const key = String(review.groomerId);
    const entry = totals.get(key) ?? { sum: 0, count: 0 };
    entry.sum += rating;
    entry.count += 1;
    totals.set(key, entry);
  }
  return new Map([...totals].map(([id, { sum, count }]) => [id, { average: sum / count, count }]));
}

/** Summary of a flat list of ratings (no grouping). */
export function ratingSummary(reviews = []) {
  return ratingsByGroomer(reviews.map((r) => ({ rating: r.rating, groomerId: 'all' }))).get('all');
}
