export function isSomething(object: unknown): boolean {
  return object !== null && object !== undefined
}

export function hasProperty(object: unknown, property: string): boolean {
  return Object.prototype.hasOwnProperty.call(object, property)
}
