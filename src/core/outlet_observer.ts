import { Multimap } from "../multimap"
import {
  SelectorObserver,
  SelectorObserverDelegate,
  ElementAttributesObserver,
  ElementAttributesObserverDelegate,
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
        this.setupSelectorObserverForOutlet(outletName)
        this.setupElementAttributesObserverForOutlet(outletName)
      })
    }

    this.dependentContexts.forEach((context) => context.refresh())
  }

  setupSelectorObserverForOutlet(outletName: string) {
    const oldObserver = this.selectorObserverMap.get(outletName)

    if (oldObserver) {
      oldObserver.stop()
      this.selectorObserverMap.delete(outletName)
    }

    const selector = this.selector(outletName)
    const selectorObserver = new SelectorObserver(document.body, selector!, this, { outletName })

    this.selectorObserverMap.set(outletName, selectorObserver)

    selectorObserver.start()
  }

  setupElementAttributesObserverForOutlet(outletName: string) {
    const elementAttributesObserver = new ElementAttributesObserver(this.scope.element, this, { outletName })
    elementAttributesObserver.start()
    this.elementAttributesObserverMap.set(outletName, elementAttributesObserver)
  }

  stop() {
    this.disconnectAllOutlets()
    this.stopSelectorObservers()
    this.stopElementAttributesObservers()
  }

  stopSelectorObservers() {
    if (this.selectorObserverMap.size > 0) {
      this.selectorObserverMap.forEach((observer) => observer.stop())
      this.selectorObserverMap.clear()
    }
  }

  stopElementAttributesObservers() {
    if (this.elementAttributesObserverMap.size > 0) {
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
    const outlet = this.getOutlet(element, outletName)

    if (outlet) {
      this.connectOutlet(outlet, element, outletName)
    }
  }

  selectorUnmatched(element: Element, _selector: string, { outletName }: OutletObserverDetails) {
    const outlet = this.getOutletFromMap(element, outletName)

    if (outlet) {
      this.disconnectOutlet(outlet, element, outletName)
    }
  }

  selectorMatchElement(element: Element, { outletName }: OutletObserverDetails) {
    const hasOutlet = this.hasOutlet(element, outletName)
    const selector = this.selector(outletName)
    const hasOutletController = element.matches(
      `[${this.context.application.schema.controllerAttribute}~=${outletName}]`
    )

    if (selector) {
      return hasOutlet && hasOutletController && element.matches(selector)
    } else {
      return hasOutlet && hasOutletController
    }
  }

  // Element Attributes observer delegate

  matchElement(element: Element): boolean {
    return element === this.context.element
  }

  matchElementsInTree(tree: Element): Element[] {
    return this.matchElement(tree) ? [tree] : []
  }

  elementAttributeAdded(_element: Element, _attributeName: string, { outletName }: OutletObserverDetails) {
    this.setupSelectorObserverForOutlet(outletName)
  }

  elementAttributeChanged(_element: Element, _attributeName: string, { outletName }: OutletObserverDetails) {
    this.refresh()
    this.setupSelectorObserverForOutlet(outletName)
  }

  elementAttributeRemoved(_element: Element, _attributeName: string, { outletName }: OutletObserverDetails) {
    this.outletsByName.getValuesForKey(outletName).forEach((outlet) => {
      this.disconnectOutlet(outlet, outlet.element, outletName)
    })

    this.setupSelectorObserverForOutlet(outletName)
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
