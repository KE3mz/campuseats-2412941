export function filterByCategory(items, category) {
  if (!category || category === 'All') return items
  return items.filter((item) => item.category === category)
}