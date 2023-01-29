import {
  ElementAttributesObserver,
  ElementAttributesObserverDelegate,
} from "../../../mutation-observers/element_attributes_observer"
import { ObserverTestCase } from "../../cases/observer_test_case"

export default class ElementAttributesObserverTests
  extends ObserverTestCase
  implements ElementAttributesObserverDelegate
{
  attributeName = "data-test"
  fixtureHTML = `<div id="element"></div>`
  observer = new ElementAttributesObserver(this.fixtureElement, this)

  async "test elementAttributeAdded"() {
    await this.setAttribute(this.fixtureElement, this.attributeName, "123")

    this.assert.deepEqual(this.calls, [
      ["elementAttributeAdded", this.fixtureElement, this.attributeName, { oldValue: null }],
    ])
  }

  async "test elementAttributeAdded for empty string"() {
    await this.setAttribute(this.fixtureElement, this.attributeName, "")

    this.assert.deepEqual(this.calls, [
      ["elementAttributeAdded", this.fixtureElement, this.attributeName, { oldValue: null }],
    ])
  }

  async "test elementAttributeAdded for attribute without value"() {
    await this.setAttribute(this.fixtureElement, this.attributeName, null!)

    this.assert.deepEqual(this.calls, [
      ["elementAttributeAdded", this.fixtureElement, this.attributeName, { oldValue: null }],
    ])
  }

  async "test elementAttributeChanged"() {
    await this.setAttribute(this.fixtureElement, this.attributeName, "123")
    await this.setAttribute(this.fixtureElement, this.attributeName, "456")

    this.assert.deepEqual(this.calls, [
      ["elementAttributeAdded", this.fixtureElement, this.attributeName, { oldValue: null }],
      ["elementAttributeChanged", this.fixtureElement, this.attributeName, { oldValue: "123" }],
    ])
  }

  async "test elementAttributeRemoved"() {
    await this.setAttribute(this.fixtureElement, this.attributeName, "123")
    await this.removeAttribute(this.fixtureElement, this.attributeName)

    this.assert.deepEqual(this.calls, [
      ["elementAttributeAdded", this.fixtureElement, this.attributeName, { oldValue: null }],
      ["elementAttributeRemoved", this.fixtureElement, this.attributeName, { oldValue: "123" }],
    ])
  }

  async "test doesn't trigger elementAttributeAdded for child element"() {
    await this.setAttribute(this.element, this.attributeName, "123")

    this.assert.deepEqual(this.calls, [])
  }

  async "test doesn't trigger elementAttributeChanged for child element"() {
    await this.setAttribute(this.element, this.attributeName, "123")
    await this.setAttribute(this.element, this.attributeName, "456")

    this.assert.deepEqual(this.calls, [])
  }

  async "test doesn't trigger elementAttributeRemoved for child element"() {
    await this.setAttribute(this.element, this.attributeName, "123")
    await this.removeAttribute(this.element, this.attributeName)

    this.assert.deepEqual(this.calls, [])
  }

  async "test elementAttributeAdded for multiple attributes"() {
    await this.setAttribute(this.fixtureElement, `${this.attributeName}-1`, "1")
    await this.setAttribute(this.fixtureElement, `${this.attributeName}-2`, "2")
    await this.setAttribute(this.fixtureElement, `${this.attributeName}-3`, "3")

    this.assert.deepEqual(this.calls, [
      ["elementAttributeAdded", this.fixtureElement, `${this.attributeName}-1`, { oldValue: null }],
      ["elementAttributeAdded", this.fixtureElement, `${this.attributeName}-2`, { oldValue: null }],
      ["elementAttributeAdded", this.fixtureElement, `${this.attributeName}-3`, { oldValue: null }],
    ])
  }

  get element() {
    return this.findElement("#element")
  }

  // Element Attributes observer delegate

  matchElement(element: Element): boolean {
    return this.fixtureElement === element
  }

  matchElementsInTree(tree: Element): Element[] {
    return this.matchElement(tree) ? [tree] : []
  }

  elementAttributeAdded(element: Element, attributeName: string, details: object) {
    this.recordCall("elementAttributeAdded", element, attributeName, details)
  }

  elementAttributeChanged(element: Element, attributeName: string, details: object) {
    this.recordCall("elementAttributeChanged", element, attributeName, details)
  }

  elementAttributeRemoved(element: Element, attributeName: string, details: object) {
    this.recordCall("elementAttributeRemoved", element, attributeName, details)
  }
}
