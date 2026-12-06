export const needs = {
  starter: "Just started", daily: "Daily meal", treats: "Eat rewards",
  combo: "Eat, drink & have fun", play: "Have fun", feeding: "Eating utensils", clean: "Cleaning"
}
export const speciesNames = { dog: "Dog", cat: "Cat", all: "Dogs & cats" }

export const catalogGroups = {
  food: "Food & nutrition box",
  supplies: "Items & accessories",
  flexible: "Flexible combos & options"
}
export const foodStages = { '': "Not applicable", young: "Dog/kitten", adult: "Adult dog/cat" }
export const intervals = { 14: "Every 2 weeks", 28: "Every 4 weeks" }
export const groupOf = product => product.group || (product.kind === 'refill' ? 'flexible' : 'supplies')
export const isRecurring = p => p?.active && p.stock > 0 && p.recurring === true
