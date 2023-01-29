import { ElementObserver, ElementObserverDelegate } from "./element_observer"

export interface ElementAttributesObserverDelegate {
  elementAttributeAdded?(element: Element, attributeName: string, details: object): void
  elementAttributeChanged?(element: Element, attributeName: string, details: object): void
  elementAttributeRemoved?(element: Element, attributeName: string, details: object): void
}

export class ElementAttributesObserver implements ElementObserverDelegate {
  private delegate: ElementAttributesObserverDelegate
  private readonly details: object

  private elementObserver: ElementObserver

  constructor(element: Element, delegate: ElementAttributesObserverDelegate, details: object = {}) {
    this.delegate = delegate
    this.details = details

    this.elementObserver = new ElementObserver(element, this)
  }

  get element(): Element {
    return this.elementObserver.element
  }

  start() {
    this.elementObserver.start()
  }

  pause(callback: () => void) {
    this.elementObserver.pause(callback)
  }

  stop() {
    this.elementObserver.stop()
  }

  refresh() {
    this.elementObserver.refresh()
  }

  get started(): boolean {
    return this.elementObserver.started
  }

  // Element observer delegate

  matchElement(element: Element): boolean {
    return element === this.element
  }

  matchElementsInTree(tree: Element): Element[] {
    const match = this.matchElement(tree) ? [tree] : []
    // const matches = Array.from(tree.querySelectorAll(this.selector))
    const matches: Element[] = []
    return match.concat(matches)
  }

  // elementMatched(element: Element) {
  //   if (this.delegate.elementMatchedAttribute) {
  //     this.delegate.elementMatchedAttribute(element, this.attributeName)
  //   }
  // }

  // elementUnmatched(element: Element) {
  //   if (this.delegate.elementUnmatchedAttribute) {
  //     this.delegate.elementUnmatchedAttribute(element, this.attributeName)
  //   }
  // }

  elementAttributeAdded(element: Element, attributeName: string) {
    if (this.delegate.elementAttributeAdded && this.element == element) {
      this.delegate.elementAttributeAdded(element, attributeName, this.details)
    }
  }

  elementAttributeChanged(element: Element, attributeName: string) {
    if (this.delegate.elementAttributeChanged && this.element == element) {
      this.delegate.elementAttributeChanged(element, attributeName, this.details)
    }
  }

  elementAttributeRemoved(element: Element, attributeName: string) {
    if (this.delegate.elementAttributeRemoved && this.element == element) {
      this.delegate.elementAttributeRemoved(element, attributeName, this.details)
    }
  }


  // elementAttributeChanged(element: Element, attributeName: string) {
  //   if (this.delegate.elementAttributeChanged && this.element === element) {
  //     this.delegate.elementAttributeChanged(element, attributeName)
  //   }
  // }

}
