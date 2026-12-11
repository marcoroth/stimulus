export function isSomething(object: unknown): boolean {
  return object !== null && object !== undefined
}

export function hasProperty(object: unknown, property: string): boolean {
  return Object.prototype.hasOwnProperty.call(object, property)
}

export function hasElementChildren(element: Element) {
  return !!Reflect.get(Element.prototype, "firstElementChild", element)
}

export function isElementNode(node: Node): node is Element {
  try {
    // Named form controls can shadow nodeType on the element itself.
    return Reflect.get(Node.prototype, "nodeType", node) == Node.ELEMENT_NODE
  } catch {
    // The browser can deny access to nodes inserted by privileged code.
    return false
  }
}
