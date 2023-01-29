import { ElementObserver, ElementObserverDelegate } from "./element_observer"

export interface ElementAttributesObserverDelegate extends ElementObserverDelegate {
  elementAttributeAdded?(element: Element, attributeName: string, details: object): void
  elementAttributeRemoved?(element: Element, attributeName: string, details: object): void
}

export class ElementAttributesObserver extends ElementObserver {
  protected delegate: ElementAttributesObserverDelegate
  protected mutationObserverInit: MutationObserverInit = { attributeOldValue: true }

  constructor(element: Element, delegate: ElementAttributesObserverDelegate, details: object = {}) {
    super(element, delegate, details)

    this.delegate = delegate
  }

  // Mutation record processing

  protected processMutation(mutation: MutationRecord) {
    if (mutation.type == "attributes") {
      this.processAttributeMutation(mutation, mutation.target as Element, mutation.attributeName!)
    }
  }

  protected processAttributeMutation(mutation: MutationRecord, element: Element, attributeName: string) {
    const { oldValue } = mutation
    const hasAttribute = element.hasAttribute(attributeName)
    const hasOldValue = typeof oldValue == "string"

    if (hasAttribute && !hasOldValue) {
      this.processAttributeAdded(element, attributeName)
    } else if (hasAttribute && hasOldValue) {
      this.processAttributeChanged(element, attributeName, oldValue)
    } else if (!hasAttribute && hasOldValue) {
      this.processAttributeRemoved(element, attributeName, oldValue)
    }
  }

  protected processAttributeAdded(element: Element, attributeName: string) {
    if (this.delegate.elementAttributeAdded && this.matchElement(element)) {
      this.delegate.elementAttributeAdded(element, attributeName, { ...this.details, oldValue: null })
    }
  }

  protected processAttributeChanged(element: Element, attributeName: string, oldValue: string) {
    if (this.delegate.elementAttributeChanged && this.matchElement(element)) {
      this.delegate.elementAttributeChanged(element, attributeName, { ...this.details, oldValue })
    }
  }

  protected processAttributeRemoved(element: Element, attributeName: string, oldValue: string) {
    if (this.delegate.elementAttributeRemoved && this.matchElement(element)) {
      this.delegate.elementAttributeRemoved(element, attributeName, { ...this.details, oldValue })
    }
  }

  // Element matching for ElementObserver

  matchElement(element: Element): boolean {
    return element === this.element && super.matchElement(element)
  }

  matchElementsInTree(tree: Element): Element[] {
    return this.matchElement(tree) ? [tree] : []
  }
}
