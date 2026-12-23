import styles from './food-doodle.module.css';

export type FoodDoodleKind = 'empanada' | 'arepas' | 'pair' | 'kitchen' | 'serving';

function Empanada() {
  return <g><path d="M8 12Q50 17 92 12C89 42 75 59 50 60C25 59 11 42 8 12Z"/><path d="M15 19C20 42 32 53 50 54C68 53 80 42 85 19"/><path d="m12 28 6-2m-1 13 6-4m3 14 4-5m10 13 2-6m12 9v-6m13 3-2-6m14-2-4-5m13-7-6-3m10-9-6-2"/></g>;
}

function Arepa() {
  return <g><path d="M7 31C5 16 18 5 34 6C51 5 62 17 60 33C61 48 50 59 33 58C18 60 5 48 7 31Z"/><path d="m20 20 5-2m13 1 5 3m-25 11 5 3m15 0 6-3m-15 15 5-1"/></g>;
}

function Spoon() {
  return <g><ellipse cx="20" cy="22" rx="12" ry="18"/><path d="M17 40 16 91q0 7 4 7t4-7l-1-51M15 14q-4 4-3 10"/></g>;
}

function Turner() {
  return <g><path d="M4 6q16-5 32 0l-3 30q-1 6-10 7v42q0 6-4 6t-4-6V43Q6 41 5 35ZM12 14l1 17m7-18v19m8-18-1 17"/></g>;
}

/** Decorative only: no labels, links, IDs or animation; layout reserves its own space. */
export function FoodDoodle({kind,tone='wine'}:{kind:FoodDoodleKind;tone?:'wine'|'paper'|'ink'}) {
  return <svg className={`${styles.ornament} ${styles[tone]}`} data-food-doodle={kind} viewBox="0 0 180 100" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {kind==='empanada'&&<><g transform="translate(29 9) rotate(-10 50 32)"><Empanada/></g><path d="m136 40 10-6m-6 22h13M20 65q-7 9 1 17"/></>}
    {kind==='arepas'&&<><g transform="translate(29 11)"><Arepa/></g><g transform="translate(85 31) scale(.85)"><Arepa/></g><path d="M19 29q-6 9-2 17m128 12q7 8 3 17"/></>}
    {kind==='pair'&&<><g transform="translate(18 0) rotate(-12 50 30) scale(.88)"><Empanada/></g><g transform="translate(97 39) scale(.78)"><Arepa/></g><path d="M145 16q11 8 9 20M28 71q12 12 30 9"/></>}
    {kind==='kitchen'&&<><g transform="translate(18 1) rotate(18 20 50) scale(.85)"><Spoon/></g><g transform="translate(69 5) rotate(-15 20 45) scale(.9)"><Turner/></g><g transform="translate(119 49) scale(.55)"><Arepa/></g></>}
    {kind==='serving'&&<><ellipse cx="89" cy="71" rx="63" ry="20"/><path d="M37 72q52 26 104 0"/><g transform="translate(49 27) scale(.7)"><Empanada/></g><path d="M112 48c-9-11 10-16 1-29m16 26c-8-9 9-14 2-25"/></>}
  </svg>;
}
