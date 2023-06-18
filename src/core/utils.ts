import { levenshtein } from "./levenshtein"

export function isSomething(object: any): boolean {
  return object !== null && object !== undefined
}

export function hasProperty(object: any, property: string): boolean {
  return Object.prototype.hasOwnProperty.call(object, property)
}

export function didyoumean(input: string, list: string[]): string {
  type score = { identifier: string; score: number }

  const scores = list
    .map((identifier) => {
      const score = levenshtein(input.toLowerCase(), identifier.toLowerCase())

      return { identifier, score } as score
    })
    .sort((a, b) => a.score - b.score)

  // TODO: don't recommend the first entry if it's too far away

  return scores[0].identifier
}
