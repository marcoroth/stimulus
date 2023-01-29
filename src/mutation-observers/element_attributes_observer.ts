export interface ElementAttributesObserverDelegate {
  elementAttributeAdded?(element: Element, attributeName: string, details: object): void
  elementAttributeChanged?(element: Element, attributeName: string, details: object): void
  elementAttributeRemoved?(element: Element, attributeName: string, details: object): void
}

export class ElementAttributesObserver {
  element: Element
  started: boolean
  private readonly details: object
  private delegate: ElementAttributesObserverDelegate
  private mutationObserver: MutationObserver
  private mutationObserverInit = { attributeOldValue: true }

  constructor(element: Element, delegate: ElementAttributesObserverDelegate, details: object = {}) {
    this.element = element
    this.started = false
    this.delegate = delegate
    this.details = details
    this.mutationObserver = new MutationObserver((mutations) => this.processMutations(mutations))
  }

  start() {
    if (!this.started) {
      this.started = true
      this.mutationObserver.observe(this.element, this.mutationObserverInit)
      this.refresh()
    }
  }

  pause(callback: () => void) {
    if (this.started) {
      this.mutationObserver.disconnect()
      this.started = false
    }

    callback()

    if (!this.started) {
      this.mutationObserver.observe(this.element, this.mutationObserverInit)
      this.started = true
    }
  }

  stop() {
    if (this.started) {
      this.mutationObserver.takeRecords()
      this.mutationObserver.disconnect()
      this.started = false
    }
  }

  refresh() {

  }

  // Mutation record processing

  private processMutations(mutations: MutationRecord[]) {
    if (this.started) {
      for (const mutation of mutations) {
        this.processMutation(mutation)
      }
    }
  }

  private processMutation(mutation: MutationRecord) {
    if (mutation.type == "attributes") {
      this.processAttributeMutation(mutation, mutation.target as Element, mutation.attributeName!)
    }
  }

  private processAttributeMutation(mutation: MutationRecord, element: Element, attributeName: string) {
    const hasAttribute = element.hasAttribute(attributeName)
    const hasOldValue = typeof mutation.oldValue == "string"

    if (hasAttribute && !hasOldValue) {
      this.processAttributeAdded(element, attributeName)
    } else if (hasAttribute && hasOldValue) {
      this.processAttributeChanged(element, attributeName)
    } else if (!hasAttribute && hasOldValue) {
      this.processAttributeRemoved(element, attributeName)
    }
  }

  private processAttributeAdded(element: Element, attributeName: string) {
    if (this.delegate.elementAttributeAdded && this.matchElement(element)) {
      this.delegate.elementAttributeAdded(element, attributeName, this.details)
    }
  }

  private processAttributeChanged(element: Element, attributeName: string) {
    if (this.delegate.elementAttributeChanged && this.matchElement(element)) {
      this.delegate.elementAttributeChanged(element, attributeName, this.details)
    }
  }

  private processAttributeRemoved(element: Element, attributeName: string) {
    if (this.delegate.elementAttributeRemoved && this.matchElement(element)) {
      this.delegate.elementAttributeRemoved(element, attributeName, this.details)
    }
  }

  // Element observer delegate

  matchElement(element: Element): boolean {
    return element === this.element
  }

  matchElementsInTree(tree: Element): Element[] {
    return this.matchElement(tree) ? [tree] : []
  }
}
