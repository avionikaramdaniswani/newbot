export const games = {
  ml: { name: 'Mobile Legends', currency: 'Diamond', mark: 'ML', tint: '#e7e1fb', packs: [86, 172, 257, 344] },
  ff: { name: 'Free Fire', currency: 'Diamond', mark: 'FF', tint: '#ffe5d2', packs: [70, 140, 355, 720] },
  pubg: { name: 'PUBG Mobile', currency: 'UC', mark: 'PUBG', tint: '#e1eee0', packs: [60, 325, 660, 1800] }
}

export async function loadCatalog(collection) {
  const products = { ...games }
  for (const { _id, ...product } of await collection.find({}).toArray()) {
    products[_id] = product
  }
  return products
}

export function groupVipPackages(items) {
  return Object.entries(Object.groupBy(items, item => item.group))
    .sort(([a], [b]) => a.localeCompare(b, 'id', { numeric: true }))
}
