import { MeshPhysicalMaterial, MeshStandardMaterial } from 'three'

const metal = (color, roughness) => new MeshPhysicalMaterial({
  color, metalness: 1, roughness, clearcoat: 0.35, clearcoatRoughness: 0.3,
})

export const brass = () => metal('#efbd62', 0.36)
export const steel = () => metal('#e8eaf4', 0.22)
export const graphite = () => new MeshPhysicalMaterial({
  color: '#343a68', metalness: 0.75, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.3,
})
export const lacquer = color => new MeshPhysicalMaterial({
  color, metalness: 0.2, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12,
})
export const matte = (color, extra) => new MeshStandardMaterial({ color, roughness: 0.8, ...extra })
