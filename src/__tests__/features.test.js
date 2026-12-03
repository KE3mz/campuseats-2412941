import { describe, it, expect } from 'vitest'
import { filterByCategory } from '../features.js'

const sampleMenu = [
  { id: '1', name: 'Nasi Kerabu', category: 'Rice', price: 8.5 },
  { id: '2', name: 'Nasi Lemak', category: 'Rice', price: 7.0 },
  { id: '3', name: 'Teh Tarik', category: 'Drinks', price: 2.5 },
]

describe('filterByCategory', () => {
  it('returns only items matching the selected category', () => {
    const result = filterByCategory(sampleMenu, 'Rice')
    expect(result).toHaveLength(2)
    expect(result.map((i) => i.name)).toEqual(['Nasi Kerabu', 'Nasi Lemak'])
  })

  it('returns all items when category is "All"', () => {
    expect(filterByCategory(sampleMenu, 'All')).toEqual(sampleMenu)
  })

  it('returns an empty array for an unknown category (edge case)', () => {
    expect(filterByCategory(sampleMenu, 'Desserts')).toEqual([])
  })
})