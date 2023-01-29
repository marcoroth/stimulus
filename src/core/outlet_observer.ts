import { Multimap } from "../multimap"
import {
  SelectorObserver,
  SelectorObserverDelegate,
  ElementAttributesObserver,
  ElementAttributesObserverDelegate
} from "../mutation-observers"
import { Context } from "./context"
import { Controller } from "./controller"

import { readInheritableStaticArrayValues } from "./inheritable_statics"

type OutletObserverDetails = { outletName: string }

export interface OutletObserverDelegate {
  outletConnected(outlet: Controller, element: Element, outletName: string): void
  outletDisconnected(outlet: Controller, element: Element, outletName: string): void
}

export class OutletObserver implements SelectorObserverDelegate, ElementAttributesObserverDelegate {
  readonly context: Context
  readonly delegate: OutletObserverDelegate
  readonly outletsByName: Multimap<string, Controller>
  readonly outletElementsByName: Multimap<string, Element>
  private selectorObserverMap: Map<string, SelectorObserver>
  private elementAttributesObserverMap: Map<string, ElementAttributesObserver>

  constructor(context: Context, delegate: OutletObserverDelegate) {
    this.context = context
    this.delegate = delegate
    this.outletsByName = new Multimap()
    this.outletElementsByName = new Multimap()
    this.selectorObserverMap = new Map()
    this.elementAttributesObserverMap = new Map()
  }

  start() {
    if (this.selectorObserverMap.size === 0) {
      this.outletDefinitions.forEach((outletName) => {
        const element = this.scope.element
        const selector = this.selector(outletName)
        const details: OutletObserverDetails = { outletName }

        if (selector) {
          // console.log(outletName, selector, element)
          const selectorObserver = new SelectorObserver(document.body, selector, this, details)
          this.selectorObserverMap.set(outletName, selectorObserver)

          const elementAttributesObserver = new ElementAttributesObserver(element, this, details)
          this.elementAttributesObserverMap.set(outletName, elementAttributesObserver)
        }
      })

      this.selectorObserverMap.forEach((observer) => observer.start())
      this.elementAttributesObserverMap.forEach((observer) => observer.start())
    }

    this.dependentContexts.forEach((context) => context.refresh())
  }

  stop() {
    if (this.selectorObserverMap.size > 0) {
      this.disconnectAllOutlets()
      this.selectorObserverMap.forEach((observer) => observer.stop())
      this.selectorObserverMap.clear()
      this.elementAttributesObserverMap.forEach((observer) => observer.stop())
      this.elementAttributesObserverMap.clear()
    }
  }

  refresh() {
    this.selectorObserverMap.forEach((observer) => observer.refresh())
    this.elementAttributesObserverMap.forEach((observer) => observer.refresh())
  }

  // Selector observer delegate

  selectorMatched(element: Element, _selector: string, { outletName }: OutletObserverDetails) {
    // console.log("selectorMatched")
    const outlet = this.getOutlet(element, outletName)

    if (outlet) {
      this.connectOutlet(outlet, element, outletName)
    }
  }

  selectorUnmatched(element: Element, _selector: string, { outletName }: OutletObserverDetails) {
    const outlet = this.getOutletFromMap(element, outletName)

    // console.log("selectorUnmatched", element)

    if (outlet) {
      this.disconnectOutlet(outlet, element, outletName)
    }
  }

  selectorMatchElement(element: Element, { outletName }: OutletObserverDetails) {
    const hasOutlet = this.hasOutlet(element, outletName)
    const selector = this.selector(outletName)
    const hasOutletController = element.matches(`[${this.context.application.schema.controllerAttribute}~=${outletName}]`)

    if (selector) {
      return hasOutlet && hasOutletController && element.matches(selector)
    } else {
      return hasOutlet && hasOutletController
    }
  }

  // Element Attributes Delegate

  elementAttributeAdded(element: Element, _attributeName: string, { outletName }: OutletObserverDetails) {
    const outlet = this.getOutletFromMap(element, outletName)

    if (outlet) {
      console.log("elementAttributeAdded", _attributeName)
      this.connectOutlet(outlet, element, outletName)
    }
  }

  elementAttributeChanged(element: Element, _attributeName: string, { outletName }: OutletObserverDetails) {
    // console.log("elementAttributeChanged", _attributeName)
    this.refresh()
  }

  elementAttributeRemoved(element: Element, _attributeName: string, { outletName }: OutletObserverDetails) {
    const outlet = this.getOutletFromMap(element, outletName)

    if (outlet) {
      console.log("elementAttributeRemoved", _attributeName)
      this.disconnectOutlet(outlet, element, outletName)
    }
  }

  // Outlet management

  connectOutlet(outlet: Controller, element: Element, outletName: string) {
    if (!this.outletElementsByName.has(outletName, element)) {
      this.outletsByName.add(outletName, outlet)
      this.outletElementsByName.add(outletName, element)
      this.selectorObserverMap.get(outletName)?.pause(() => this.delegate.outletConnected(outlet, element, outletName))
    }
  }

  disconnectOutlet(outlet: Controller, element: Element, outletName: string) {
    if (this.outletElementsByName.has(outletName, element)) {
      this.outletsByName.delete(outletName, outlet)
      this.outletElementsByName.delete(outletName, element)
      this.selectorObserverMap
        .get(outletName)
        ?.pause(() => this.delegate.outletDisconnected(outlet, element, outletName))
    }
  }

  disconnectAllOutlets() {
    for (const outletName of this.outletElementsByName.keys) {
      for (const element of this.outletElementsByName.getValuesForKey(outletName)) {
        for (const outlet of this.outletsByName.getValuesForKey(outletName)) {
          this.disconnectOutlet(outlet, element, outletName)
        }
      }
    }
  }

  // Private

  private selector(outletName: string) {
    return this.scope.outlets.getSelectorForOutletName(outletName)
  }

  // private outletAttributeFor(outletName: string) {
  //   return this.context.schema.outletAttributeForScope(this.identifier, outletName)
  // }

  private get outletDependencies() {
    const dependencies = new Multimap<string, string>()

    this.router.modules.forEach((module) => {
      const constructor = module.definition.controllerConstructor
      const outlets = readInheritableStaticArrayValues(constructor, "outlets")

      outlets.forEach((outlet) => dependencies.add(outlet, module.identifier))
    })

    return dependencies
  }

  private get outletDefinitions() {
    return this.outletDependencies.getKeysForValue(this.identifier)
  }

  private get dependentControllerIdentifiers() {
    return this.outletDependencies.getValuesForKey(this.identifier)
  }

  private get dependentContexts() {
    const identifiers = this.dependentControllerIdentifiers
    return this.router.contexts.filter((context) => identifiers.includes(context.identifier))
  }

  private hasOutlet(element: Element, outletName: string) {
    return !!this.getOutlet(element, outletName) || !!this.getOutletFromMap(element, outletName)
  }

  private getOutlet(element: Element, outletName: string) {
    return this.application.getControllerForElementAndIdentifier(element, outletName)
  }

  private getOutletFromMap(element: Element, outletName: string) {
    return this.outletsByName.getValuesForKey(outletName).find((outlet) => outlet.element === element)
  }

  private get scope() {
    return this.context.scope
  }

  private get identifier() {
    return this.context.identifier
  }

  private get application() {
    return this.context.application
  }

  private get router() {
    return this.application.router
  }
}
