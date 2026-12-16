import * as Dyn from './dynasty'
import type { Game } from './engine'
import { credit, pay, working, once } from './social'
import { season, state, countries } from './industry'
import { post, rivals, initial } from './world'
export const premises = [
  'Home studio',
  'Loft créatif',
  'Maison de disques',
  'Campus international',
  'Tour du label',
]
export const upgrades = [0, 42000, 125000, 320000, 800000]
export const team = [
  ['Coach', 420, 'Rend 12 points d’énergie par jour.'],
  ['Ingénieur son', 850, 'Ajoute 4 points de qualité par sortie.'],
  ['Manager', 680, 'Propose de renouveler automatiquement les contrats.'],
  ['Responsable boutique', 520, 'Double les ventes quotidiennes et peut réassortir le stock.'],
  ['Attachée de presse', 730, 'Développe la communauté de chaque artiste actif de 95 fans par jour.'],
] as const
export const products = [
  ['Affiches', 4, 10],
  ['T-shirts', 12, 29],
  ['Vinyles', 20, 39],
] as const
export type Empire = {
  hq: number
  staff: number[]
  stock: number[]
  sold: number[]
  branches: string[]
  owned: number[]
  auto: boolean
  restock: boolean
  festival?: { name: string; date: number; city: string; ids: string[]; price: number; cost: number }
  debt: number
  summary: string[]
}
export function empty(): Empire {
  return {
    hq: 0,
    staff: [],
    stock: [0, 0, 0],
    sold: [0, 0, 0],
    branches: [],
    owned: [],
    auto: false,
    restock: false,
    debt: 0,
    summary: [],
  }
}
export const office = (g: Game) => (g.empire ??= empty())
export const hired = (g: Game, i: number) => !!g.empire?.staff.includes(i)
export const upkeep = (e: Empire) => e.staff.reduce((n, i) => n + team[i][1], 0) + e.branches.length * 275
export function upgrade(g: Game) {
  const e = office(g)
  if (!upgrades[e.hq + 1]) throw Error('Siège au maximum.')
  pay(g, upgrades[e.hq + 1])
  e.hq++
  g.rep += 5
  return premises[e.hq] + ' · +5 réputation'
}
export function recruit(g: Game, i: number) {
  const e = office(g)
  if (!team[i]) throw Error('Poste invalide.')
  if (hired(g, i)) {
    e.staff = e.staff.filter((n) => n !== i)
    if (i === 2) e.auto = false
    if (i === 3) e.restock = false
    return 'Contrat terminé'
  }
  if (e.staff.length >= 1 + e.hq) throw Error('Agrandis le siège.')
  pay(g, team[i][1])
  e.staff.push(i)
  return team[i][0] + ' · premier salaire versé'
}
export function order(g: Game, i: number) {
  const e = office(g)
  if (!products[i]) throw Error('Produit indisponible.')
  pay(g, products[i][1] * 200)
  e.stock[i] += 200
  return products[i][0] + ' · 200 pièces en stock'
}
export function branch(g: Game, country: string) {
  const e = office(g)
  if (e.branches.includes(country)) {
    e.branches = e.branches.filter((c) => c !== country)
    return 'Antenne fermée'
  }
  if (!countries.includes(country) || e.branches.length >= e.hq * 4) throw Error('Agrandis le siège.')
  pay(g, 35000)
  e.branches.push(country)
  return 'Nouvelle antenne · ' + country
}
export function price(g: Game, i: number) {
  return Math.round(350000 + (g.world?.labels ?? initial(g.day))[i].score * 3)
}
export function acquire(g: Game, i: number) {
  const e = office(g)
  if (Dyn.allied(g)?.i === i || Dyn.closed(g, i) || !rivals[i] || e.hq < 2 || e.owned.includes(i))
    throw Error('Acquisition indisponible.')
  pay(g, price(g, i))
  e.owned.push(i)
  g.rep += 15
  post(
    g,
    'Studio Presse',
    g.label + ' rachète ' + rivals[i] + '. La filiale conserve sa direction artistique.',
  )
  return 'Acquisition · ' + rivals[i]
}
export function fund(g: Game) {
  once(g, 'investor')
  const e = office(g)
  e.debt = 130000
  g.cash += 100000
  return 'Apport de 100 000 € · cession de 15 % des recettes futures jusqu’à 130 000 €'
}
export function dividend(before: Game, g: Game) {
  if (!g.empire?.debt) return
  const n = Math.min(g.empire.debt, Math.round((g.income - before.income) * 0.15), g.cash)
  if (n > 0) {
    g.cash -= n
    g.empire.debt -= n
  }
}
export const festivalCost = (n: number) => 30000 + n * 12000
export function festival(g: Game, name: string, ids: string[], city: string, ticket: number) {
  const e = office(g)
  if (
    !name.trim() ||
    name.length > 32 ||
    !countries.includes(city) ||
    !ids.length ||
    ids.length > 4 ||
    new Set(ids).size !== ids.length ||
    ![20, 35, 50].includes(ticket) ||
    e.festival
  )
    throw Error('Vérifie la programmation.')
  if (
    ids.some(
      (id) =>
        !g.team.some((a) => a.id === id && a.until >= g.day + 3) ||
        g.bookings.some((b) => b.day === g.day + 3 && b.artist === id),
    )
  )
    throw Error('Il faut un contrat valide et une date libre dans trois jours.')
  const cost = festivalCost(ids.length)
  pay(g, cost)
  e.festival = { name, ids, price: ticket, cost, date: g.day + 3, city }
  post(g, g.label, name + ' · concert événement dans trois jours · ' + city)
  return 'Festival annoncé · J' + (g.day + 3)
}
export function attendance(g: Game, ids: string[], country: string, price: number) {
  const local = g.industry?.local[country] || 0
  const pool = g.team
    .filter((a) => ids.includes(a.id))
    .reduce(
      (n, a) =>
        n + (400 + Math.sqrt(a.fans) * 6) * (a.country === country ? 1.45 : 1) * (a.energy < 45 ? 0.75 : 1),
      0,
    )
  return Math.min(12000, Math.round(pool * (1 + local / 120) * (1.55 - price / 55)))
}
export function operate(g: Game) {
  if (!g.empire) return
  const e = g.empire,
    notes: string[] = []
  while (g.cash < upkeep(e)) {
    if (e.branches.length) notes.push('Fermeture · ' + e.branches.pop())
    else {
      const id = e.staff.pop()!
      notes.push('Fin de contrat · ' + team[id][0])
      if (id === 2) e.auto = false
      if (id === 3) e.restock = false
    }
  }
  if (notes.length) post(g, 'Direction', notes.join(' • '))
  const fees = upkeep(e)
  if (fees) {
    pay(g, fees)
    notes.push('Charges −' + fees + ' €')
  }
  for (const country of e.branches) {
    const x = state(g)
    x.local[country] = Math.min(80, (x.local[country] || 0) + 1)
  }
  const active = working(g)
  for (const a of active) {
    if (hired(g, 0)) a.energy = Math.min(100, a.energy + 12)
    if (hired(g, 4)) a.fans += 95
    if (
      (a.relationship ?? 60) >= 35 &&
      a.age < Dyn.limit(a) &&
      e.auto &&
      hired(g, 2) &&
      a.until === g.day &&
      g.cash >= a.requestedAdvance
    ) {
      pay(g, a.requestedAdvance)
      a.until += 30
      a.currentContract = {
        ...a.currentContract,
        duration: 30,
        royalty: a.requestedRoyalty,
        advance: a.requestedAdvance,
      }
      notes.push(a.name + ' renouvelé · −' + a.requestedAdvance + ' €')
    }
  }
  const audience = active.reduce((n, a) => n + a.fans, 0)
  let shop = 0
  products.forEach(([, cost, price], i) => {
    const sold = Math.min(e.stock[i], Math.ceil((Math.sqrt(audience) * (hired(g, 3) ? 2 : 1)) / (4 + i * 3)))
    e.stock[i] -= sold
    e.sold[i] += sold
    shop += sold * price
    if (e.restock && hired(g, 3) && e.stock[i] < 20 && g.cash >= cost * 200) {
      order(g, i)
      notes.push('Réassort −' + cost * 200 + ' €')
    }
  })
  if (shop) {
    credit(g, shop)
    notes.push('Boutique +' + shop + ' €')
  }
  for (const i of e.owned) {
    const l = g.world!.labels[i],
      value = Math.min(Math.floor(l.budget * 0.06), Math.floor(l.score * 0.06))
    l.budget -= value
    credit(g, value)
    notes.push(l.name + ' +' + value + ' €')
  }
  const f = e.festival
  if (f && f.date <= g.day) {
    const n = attendance(g, f.ids, f.city, f.price)
    for (const a of active.filter((t) => f.ids.includes(t.id))) {
      a.shows++
      a.fans += Math.floor((n * 0.32) / f.ids.length)
      a.energy = Math.max(0, a.energy - 30)
    }
    credit(g, n * f.price)
    const msg = f.name + ' · ' + n + ' entrées · ' + (n * f.price - f.cost) + ' € nets'
    post(g, 'Festival', msg)
    notes.push(msg)
    delete e.festival
  }
  e.summary = notes
}
export function valid(e: Empire) {
  const array = (a: number[]) => Array.isArray(a) && a.every((n) => Number.isSafeInteger(n) && n >= 0)
  return (
    e === undefined ||
    (!!e &&
      Number.isInteger(e.hq) &&
      !!premises[e.hq] &&
      array(e.staff) &&
      new Set(e.staff).size === e.staff.length &&
      e.staff.length <= 1 + e.hq &&
      e.staff.every((i) => !!team[i]) &&
      array(e.stock) &&
      e.stock.length === 3 &&
      array(e.sold) &&
      e.sold.length === 3 &&
      array(e.owned) &&
      new Set(e.owned).size === e.owned.length &&
      e.owned.every((i) => !!rivals[i]) &&
      Array.isArray(e.branches) &&
      new Set(e.branches).size === e.branches.length &&
      e.branches.every((c) => countries.includes(c)) &&
      Array.isArray(e.summary) &&
      e.summary.every((t) => typeof t === 'string') &&
      Number.isFinite(e.debt) &&
      (!e.festival ||
        (typeof e.festival.name === 'string' &&
          Array.isArray(e.festival.ids) &&
          countries.includes(e.festival.city) &&
          [e.festival.cost, e.festival.date, e.festival.price].every(Number.isFinite))))
  )
}
