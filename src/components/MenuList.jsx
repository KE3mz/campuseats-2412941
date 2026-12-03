import { useMemo } from 'react'
import MenuItemCard from './MenuItemCard.jsx'
import { useCart } from '../hooks/useCart.js'
import { filterByCategory } from '../features.js'

function MenuList({ items, categories = ['All'], activeCategory = 'All', onSelectCategory }) {
  const { addToCart } = useCart()

  const visibleItems = useMemo(
    () => filterByCategory(items || [], activeCategory),
    [items, activeCategory],
  )

  return (
    <div className="menu-section">
      <div className="category-filters">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={activeCategory === category ? 'btn active' : 'btn'}
            onClick={() => onSelectCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {visibleItems.length === 0 ? (
        <p className="muted">No items in this category.</p>
      ) : (
        <div className="grid">
          {visibleItems.map((item) => (
            <MenuItemCard
              key={item.id}
              item={item}
              onAdd={addToCart}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default MenuList