/**
 * A routine step icon from what the parent typed ("Brush teeth" -> tooth),
 * so steps typed by hand stop all showing the same checkmark (December 2026
 * request). Rules run in order and the first match wins, so compound phrases
 * ("water the plants", "walk the dog") come before the single words they
 * contain. Returns null when nothing fits; the builder keeps its current icon.
 */

import type { RoutineIconKey } from '@/lib/constants/routine-icons'

const RULES: [RegExp, RoutineIconKey][] = [
  [/\bwater(ing)? (the )?(plants?|garden|flowers?)\b|\bplants?\b/, 'water-plants'],
  [/\bwalk (the )?dog\b|\bdog walk/, 'walk-dog'],
  [/\b(feed|fed)\b|\bpets?\b|\bfish\b|\bcat\b|\bhamster\b/, 'feed-pet'],
  [/\bfloss/, 'floss-teeth'],
  [/\bteeth\b|\btooth|\btoothbrush/, 'brush-teeth'],
  [/\bhair\b|\bcomb\b/, 'brush-hair'],
  [/\b(wash|clean) (your |my )?face\b|\bface\b/, 'wash-face'],
  [/\bhands?\b/, 'wash-hands'],
  [/\b(pajamas?|pyjamas?|pjs?|jammies)\b/, 'put-on-pajamas'],
  [/\b(shoes?|socks?|boots?|sneakers?)\b/, 'put-on-shoes'],
  [/\bmake (the |your |my )?bed\b|\bbed made\b/, 'make-bed'],
  [/\b(dress(ed)?|clothes|uniform|outfit)\b/, 'get-dressed'],
  [/\bbreakfast\b/, 'eat-breakfast'],
  [/\blunch\b/, 'eat-lunch'],
  [/\b(dinner|supper)\b/, 'eat-dinner'],
  [/\bsnack\b/, 'have-snack'],
  [/\bmilk\b/, 'drink-milk'],
  [/\b(fruit|apple|banana)\b/, 'eat-fruit'],
  [/\b(veggies|vegetables?|greens)\b/, 'eat-veggies'],
  [/\b(water|drink)\b/, 'drink-water'],
  [/\b(set|setting) (the )?table\b/, 'set-table'],
  [/\b(dishes|plates?|dishwasher)\b/, 'clear-dishes'],
  [/\b(backpack|book ?bag|school ?bag)\b/, 'pack-backpack'],
  [/\bhomework\b/, 'do-homework'],
  [/\bmath\b/, 'practice-math'],
  [/\bstory\b/, 'bedtime-story'],
  [/\b(read|reading|book)\b/, 'read-book'],
  [/\bstudy|\bspelling\b/, 'study'],
  [/\bdesk\b/, 'organize-desk'],
  [/\bshower\b/, 'take-shower'],
  [/\bbath\b/, 'take-bath'],
  [/\b(potty|toilet|bathroom|pee)\b/, 'use-bathroom'],
  [/\bdeodorant\b/, 'put-on-deodorant'],
  [/\bnails?\b/, 'clip-nails'],
  [/\b(trash|garbage|recycling|bins?)\b/, 'take-out-trash'],
  [/\btoys?\b|\blegos?\b/, 'put-away-toys'],
  [/\blaundry\b|\bfold\b/, 'fold-laundry'],
  [/\bvacuum/, 'vacuum'],
  [/\bdust/, 'dust'],
  [/\b(clean|tidy|pick up)\b.*\broom\b|\broom\b/, 'clean-room'],
  [/\b(cook|bake|baking)\b/, 'help-cook'],
  [/\b(piano|guitar|violin|drums?|instrument|cello|flute)\b/, 'play-instrument'],
  [/\bmusic\b|\bsong\b/, 'calm-music'],
  [/\bdance|\bdancing\b/, 'dance'],
  [/\byoga\b/, 'yoga'],
  [/\bstretch/, 'stretch'],
  [/\b(exercise|workout|push ?ups?|jumping jacks)\b/, 'exercise'],
  [/\b(soccer|basketball|baseball|football|hockey|sports?|practice)\b/, 'sports'],
  [/\b(bike|scooter)\b/, 'ride-bike'],
  [/\boutside\b|\bplay outdoors\b/, 'play-outside'],
  [/\bpuzzle/, 'do-puzzle'],
  [/\b(draw|paint|color|colour)/, 'draw-paint'],
  [/\b(blocks?|build)\b/, 'build-blocks'],
  [/\bgames?\b/, 'play-game'],
  [/\balarm\b/, 'set-alarm'],
  [/\b(hugs?|kiss(es)?|cuddle)\b/, 'hugs-kisses'],
  [/\b(lights? out|sleep|bedtime|go to bed)\b/, 'lights-out'],
  [/\b(wake|get up|rise)\b/, 'wake-up'],
]

export function suggestStepIcon(title: string): RoutineIconKey | null {
  const t = ` ${title.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ')} `
  if (!t.trim()) return null
  for (const [re, key] of RULES) if (re.test(t)) return key
  return null
}
