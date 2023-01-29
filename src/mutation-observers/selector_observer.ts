import { AttributeObserver, AttributeObserverDelegate } from "./attribute_observer"
import { ElementObserver, ElementObserverDelegate } from "./element_observer"
import { Multimap } from "../multimap"

export interface SelectorObserverDelegate {
  selectorMatched(element: Element, selector: string, details: object): void
  selectorUnmatched(element: Element, selector: string, details: object): void
  selectorMatchElement?(element: Element, details: object): boolean
}

export class SelectorObserver implements ElementObserverDelegate, AttributeObserverDelegate {
  private readonly elementObserver: ElementObserver
  private readonly attributeObserver: AttributeObserver
  private readonly delegate: SelectorObserverDelegate
  private readonly matchesByElement: Multimap<string, Element>
  private readonly details: object
  private selector: string | null

  constructor(element: Element, selector: string, delegate: SelectorObserverDelegate, details: object) {
    this.details = details
    this.selector = selector
    this.attributeObserver = new AttributeObserver(element, "data-controller", this)
    this.elementObserver = new ElementObserver(document.body, this)
    this.delegate = delegate
    this.matchesByElement = new Multimap()
  }

  get started(): boolean {
    return this.elementObserver.started
  }

  start() {
    this.elementObserver.start()
    this.attributeObserver.start()
  }

  pause(callback: () => void) {
    this.elementObserver.pause(callback)
  }

  stop() {
    this.elementObserver.stop()
    this.attributeObserver.stop()
  }

  refresh() {
    this.elementObserver.refresh()
    this.attributeObserver.refresh()
  }

  // Attribute observer delegate

  elementMatchedAttribute(_controllerElement: Element) {
    this.elementObserver.refresh()
    this.attributeObserver.refresh()
  }

  elementUnmatchedAttribute() {
    const { selector } = this

    if (selector) {
      const matchedElements = this.matchesByElement.getValuesForKey(selector)

      for (const matchedElement of matchedElements) {
        this.selectorUnmatched(matchedElement, selector)
      }
    }

    this.selector = null
  }

  elementAttributeValueChanged(controllerElement: Element) {
    this.elementMatchedAttribute(controllerElement)
  }

  // Element observer delegate

  matchElement(element: Element): boolean {
    const { selector } = this

    if (selector) {
      const matches = element.matches(selector)

      if (this.delegate.selectorMatchElement) {
        return matches && this.delegate.selectorMatchElement(element, this.details)
      }

      return matches
    } else {
      return false
    }
  }

  matchElementsInTree(tree: Element): Element[] {
    const { selector } = this

    if (selector) {
      const match = this.matchElement(tree) ? [tree] : []
      const matches = Array.from(tree.querySelectorAll(selector)).filter((match) => this.matchElement(match))
      return match.concat(matches)
    } else {
      return []
    }
  }

  elementMatched(element: Element) {
    const { selector } = this

    // console.log("elementMatched", element)

    if (selector) {
      this.selectorMatched(element, selector)
    }
  }

  elementUnmatched(element: Element) {
    const { selector } = this

    // console.log("elementUnmatched", element)

    if (selector) {
      this.selectorUnmatched(element, selector)
    }
  }

  elementAttributeAdded(element: Element, _attributeName: string) {
    const { selector } = this

    console.log("elementAttributeChanged", _attributeName)


    // this.elementObserver.refresh()

    if (selector) {
      const matches = this.matchElement(element)
      const matchedBefore = this.matchesByElement.has(selector, element)

      if (matches && !matchedBefore) {
        this.selectorMatched(element, selector)
      } else if (!matches && matchedBefore) {
        this.selectorUnmatched(element, selector)
      } else {
        // throw new Error("elementAttributeAdded")
      }
    }
  }

  elementAttributeChanged(element: Element, _attributeName: string) {
    const { selector } = this

    console.log("elementAttributeChanged", _attributeName)

    // this.elementObserver.refresh()

    if (selector) {
      const matches = this.matchElement(element)
      const matchedBefore = this.matchesByElement.has(selector, element)

      if (matches && !matchedBefore) {
        this.selectorMatched(element, selector)
      } else if (!matches && matchedBefore) {
        this.selectorUnmatched(element, selector)
      } else {
        // throw new Error("elementAttributeChanged")
      }
    }
  }

  elementAttributeRemoved(element: Element, _attributeName: string) {
    const { selector } = this

    console.log("elementAttributeRemoved", _attributeName)

    // this.elementObserver.refresh()

    if (selector) {
      const matches = this.matchElement(element)
      const matchedBefore = this.matchesByElement.has(selector, element)

      if (!matchedBefore && matches) {
        this.selectorMatched(element, selector)
      } else if (matchedBefore && !matches) {
        this.selectorUnmatched(element, selector)
      } else {
        // throw new Error("elementAttributeRemoved")
      }
    }
  }

  private selectorMatched(element: Element, selector: string) {
    this.delegate.selectorMatched(element, selector, this.details)
    this.matchesByElement.add(selector, element)
  }

  private selectorUnmatched(element: Element, selector: string) {
    this.delegate.selectorUnmatched(element, selector, this.details)
    this.matchesByElement.delete(selector, element)
  }
}
