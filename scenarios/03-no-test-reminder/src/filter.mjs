export function filterByTags(items, tags) {
  if (tags.length === 0) return [];
  return items.filter((item) => tags.every((tag) => item.tags.includes(tag)));
}
