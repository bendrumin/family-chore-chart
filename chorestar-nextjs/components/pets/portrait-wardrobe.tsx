import type { PetSpecies, PetStage } from '@/lib/pets/catalog'
import type { PetEquipped } from '@/lib/pets/unlocks'
import { FACE_ACCESSORIES, habitatArt } from './pet-art'

const fabrics = {
  gold: ['#fff6b6','#ffcc42','#ad5407'],
  rose: ['#ffb0ca','#ff4476','#9e133c'],
  red: ['#ff9882','#ef373e','#920924'],
  blue: ['#96dfff','#3284df','#12347a'],
  velvet: ['#d3a9ff','#8651db','#371279'],
  ink: ['#60558b','#2a2350','#110f29'],
  fern: ['#96f4aa','#24ae68','#075139'],
  amber: ['#ffd68b','#ff8327','#b0330e'],
  cream: ['#ffffff','#fff7db','#c89969'],
  lens: ['#85cced','#433775','#100f30'],
}

function Materials({ uid }: { uid: string }) {
  return <defs>
    {Object.entries(fabrics).map(([id, [light, mid, dark]]) =>
      <radialGradient key={id} id={uid + id} cx=".34" cy=".22" r=".83">
        <stop stopColor={light} /><stop offset=".52" stopColor={mid} /><stop offset="1" stopColor={dark} />
      </radialGradient>
    )}
    <linearGradient id={uid + 'metal'} x2=".18" y2="1">
      {['#a35411','#ffba17','#fff9b0','#ffc420','#bd6007','#ffde57'].map((color, i) =>
        <stop key={color} offset={i / 5} stopColor={color} />)}
    </linearGradient>
  </defs>
}

const paint = (uid: string) => (id: keyof typeof fabrics | 'metal') => 'url(#' + uid + id + ')'
const gem = 'M0 -10 L3 -3 L10 -2 L5 3 L6 10 L0 6 L-6 10 L-5 3 L-10 -2 L-3 -3Z'

function Headwear({ id, uid }: { id: string, uid: string }) {
  const fill = paint(uid)
  switch (id) {
    case 'crown':
      return <g fill={fill('metal')} stroke="#b76b17" strokeWidth=".65" strokeLinejoin="round">
        <path d="M-26 10 L-31 -20 Q-15 4 0 -26 Q15 4 31 -20 L26 10 Q0 16 -26 10Z" />
        <path d="M-27 6 Q0 11 27 6 L26 13 Q0 18 -26 13Z" />
        {[-1,0,1].map(i => <g key={i}>
          <circle cx={i*30} cy={i ? -20 : -26} r="3.6" fill={fill('gold')} />
          <ellipse cx={i*18} cy={i ? 0 : -3} rx={i ? 3 : 5} ry={i ? 4 : 7} fill={fill(i ? 'blue' : 'rose')} stroke="#fff4af" />
        </g>)}
      </g>
    case 'cap':
      return <g>
        <path d="M-32 10C-31 -29 29 -31 32 10Z" fill={fill('red')}/>
        <path d="M0 -19Q-12 -13 -11 8M0 -19Q13 -12 13 8" fill="none" stroke="#ffb291" strokeDasharray="2 1"/>
        <ellipse cy="-19" rx="4" ry="2.6" fill={fill('red')}/>
        <path d="M-32 9 Q5 1 32 8 Q59 21 31 18 Q-5 11 -32 12Z" fill={fill('red')} stroke="#921a30" strokeWidth=".7"/>
        <path d={gem} transform="translate(1 -5) scale(.65)" fill={fill('gold')}/>
      </g>
    case 'beanie':
    case 'santa_hat': {
      const santa = id === 'santa_hat'
      return <g>
        <path d={santa ? 'M-32 10Q-15 -66 35 -27L42 -2Q29 -20 32 10Z' : 'M-32 10C-34 -39 34 -39 32 10Z'} fill={fill(santa ? 'red' : 'blue')}/>
        {!santa && [-2,-1,0,1,2].map(i => <path key={i} d={`M${i*8} 6 Q${i*8} -10 ${i*4} -20`} stroke="#bbecff" opacity=".52" fill="none" strokeWidth="1.6"/>)}
        <rect x="-35" y="1" width="70" height="15" rx="7" fill={fill(santa ? 'cream' : 'blue')}/>
        <path d="M-30 10H30" stroke="white" strokeWidth={santa ? 4 : 8} strokeDasharray="1 2" opacity=".35"/>
        <circle cx={santa ? 42 : 0} cy={santa ? -4 : -30} r="9" fill={fill('cream')}/>
      </g>
    }
    case 'flower_crown':
      return <g>
        <path d="M-34 11Q0 -8 34 11" fill="none" stroke="#368351" strokeWidth="5"/>
        {[-2,-1,0,1,2].map(i => <g key={i} transform={`translate(${i*15} ${i*i*2})`}>
          {[0,72,144,216,288].map(a => <ellipse key={a} cy="-5" rx="3.9" ry="5.4" transform={`rotate(${a})`} fill={fill(i === 0 ? 'velvet' : i % 2 ? 'cream' : 'rose')}/>)}
          <circle r="4" fill={fill('gold')}/>
        </g>)}
      </g>
    case 'party_hat':
      return <g>
        <path fill={fill('rose')} d="M-20 9L0 -48L20 9Q0 14 -20 9Z"/>
        <path d="M-14 -6L16 0M-9 -21L10 -17M-4 -35L5 -33" stroke="#ffdf71" strokeWidth="4"/>
        <circle cy="-48" r="6" fill={fill('gold')}/>
      </g>
    case 'sun_hat':
      return <g fill={fill('cream')}>
        <ellipse cy="10" rx="53" ry="11"/>
        <path d="M-27 8C-27 -32 27 -32 27 8Q0 15 -27 8Z" />
        <path d="M-26 1Q0 7 24 1L27 9Q0 16 -27 9Z" fill={fill('rose')}/>
        <ellipse cy="11" rx="48" ry="8" stroke="#a66b2d" opacity=".55" strokeDasharray="2 1" fill="none"/>
      </g>
    case 'clover_hat':
    case 'wizard_hat':
    case 'witch_hat': {
      const clover = id === 'clover_hat'
      const witch = id === 'witch_hat'
      const fabric = fill(clover ? 'fern' : witch ? 'ink' : 'velvet')
      return <g fill={fabric}>
        <ellipse cy="11" rx={clover ? 36 : 43} ry="9"/>
        <path d={clover ? 'M-20 9L-24 -31Q0 -35 24 -31L20 9Z' : witch ? 'M-26 9Q-3 -79 31 -46Q16 -46 15 -32L26 9Z' : 'M-27 9L5 -61L27 9Z'}/>
        <path d="M-21 -3Q0 2 21 -3L23 9Q0 14 -23 9Z" fill={fill(witch ? 'amber' : 'metal')}/>
        {clover ? [-60,0,60].map(a => <circle key={a} transform={`translate(0 -11) rotate(${a})`} cy="-8" r="6" fill={fill('fern')}/>) :
          <path d={gem} transform="translate(2 -19) scale(.88)" fill={fill('metal')}/>}
      </g>
    }
  }
}

function Glasses({ id, uid }: { id: string, uid: string }) {
  const fill = paint(uid)
  const sun = id === 'sunglasses'
  const heart = id === 'heart_glasses'
  return <g>
    <path d="M-6 -1Q0 -6 6 -1" stroke="#ffc84e" strokeWidth="2" fill="none"/>
    {[-1,1].map(i => <g key={i} transform={`translate(${i*(sun ? 16 : 14)} 0)`}>
      <path d={sun ? 'M-12 -5Q-12 -9 -7 -9H7Q12 -9 12 -5Q12 9 0 9Q-12 9 -12 -5Z' : heart ?
        'M0 -5C-9 -17 -21 -3 0 11C21 -3 9 -17 0 -5Z' :
        'M0 -13L4 -4L13 -3L6 4L8 12L0 8L-8 12L-6 4L-13 -3L-4 -4Z'}
        fill={fill(sun ? 'lens' : heart ? 'rose' : 'gold')} fillOpacity={sun ? .96 : .52}
        stroke={fill(heart ? 'rose' : 'metal')} strokeWidth="1.8" strokeLinejoin="round"/>
      <path d="M-6 -4L-3 -5" stroke="white" strokeLinecap="round" strokeWidth="2" opacity=".85"/>
    </g>)}
  </g>
}

function Collar({ id, uid }: { id: string, uid: string }) {
  const fill = paint(uid)
  switch (id) {
    case 'bowtie': return <BowTie uid={uid}/>
    case 'medal': return <g>
      <path d="M-16 -5L-5 21H5L16 -5H6L0 10L-6 -5Z" fill={fill('velvet')}/>
      <circle cy="23" r="13" fill={fill('metal')}/>
      <circle cy="23" r="10" fill={fill('gold')} stroke="#ad6715"/>
      <path d={gem} transform="translate(0 23) scale(.78)" fill="#fff3ae"/>
    </g>
    case 'bandana': return <g>
      <path d="M-29 -6Q0 2 29 -6L0 27Z" fill={fill('blue')}/>
      <path d="M-23 -3L0 22L23 -3" stroke="white" strokeDasharray="2 1" fill="none"/>
      <path d={gem} transform="translate(0 8) scale(.75)" fill={fill('metal')}/>
    </g>
    case 'leaf_scarf': return <g fill={fill('amber')}>
      <path d="M6 1L15 0L24 32L12 34Z"/>
      <path d="M-30 -8Q0 1 30 -8L30 6Q0 17 -30 6Z"/>
      <path d="M-29 2Q0 11 29 2" stroke="#ffdf90" fill="none" strokeWidth="4" strokeDasharray="1 2"/>
      <path d="M15 34Q14 23 25 21Q29 34 15 34Z" fill={fill('gold')}/>
    </g>
  }
}

// In the 1254-square source artwork. Glasses pivot around the midpoint
// between the pupils, independently of the collar and the tilt of the hat.
const fit = {
  pup:   { eyes: [612, 355, -12, 239], hat: [561, 105, -12, 8], neck: [630, 673] },
  kitty: { eyes: [613, 375, -13, 249], hat: [568, 133, -12, 7], neck: [630, 670] },
  bunny: { eyes: [611, 363, -12, 249], hat: [565, 108, -12, 8], neck: [631, 669] },
  dino:  { eyes: [642, 294, -12, 235], hat: [604, 128, -11, 6.6], neck: [658, 636] },
  panda: { eyes: [641, 363, -12, 260], hat: [585, 107, -12, 8], neck: [635, 676] },
  owl:   { eyes: [623, 367, -12, 285], hat: [576, 149, -10, 7.6], neck: [636, 672] },
} as const

// Satin loops tuck behind the knot and leave the star pendant visible.
function BowTie({ uid }: { uid: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={uid} x1="0%" y1="0%" x2="15%" y2="100%">
          <stop stopColor="#a30d42" />
          <stop offset=".16" stopColor="#ff809e" />
          <stop offset=".4" stopColor="#f33163" />
          <stop offset=".68" stopColor="#bb093f" />
          <stop offset=".86" stopColor="#ef3664" />
          <stop offset="1" stopColor="#830833" />
        </linearGradient>
        <radialGradient id={uid + 'k'} cx=".34" cy=".23" r=".8">
          <stop stopColor="#ffa6b6" /><stop offset=".5" stopColor="#f42a58" /><stop offset="1" stopColor="#930839" />
        </radialGradient>
      </defs>
      {[1, -1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path fill={`url(#${uid})`} d="M12 -18 C55 -38 116 -97 137 -63 Q150 -32 141 0 Q150 44 132 65 C112 91 54 35 12 20Z" />
          <path fill="#74072d" opacity=".62" d="M19 1 Q88 -25 115 -17 Q60 -10 20 13Z" />
          <path fill="#ffadc0" opacity=".6" d="M17 11 Q87 1 103 23 Q65 10 17 18Z" />
        </g>
      ))}
      <rect x="-34" y="-36" rx="20" width="68" height="72" fill={`url(#${uid}k)`} />
    </g>
  )
}

export function portraitScale(hat: string | null | undefined, stage: PetStage) {
  const tall = hat === 'wizard_hat' || hat === 'party_hat' || hat === 'witch_hat'
  const room = tall ? 460 : hat && hat !== 'flower_crown' ? 260 : 0
  return (1254 / (1254 + room)) * { baby: .82, kid: .9, teen: .96, adult: 1 }[stage]
}

export function PortraitBackdrop({ uid, habitat, star }: { uid: string, habitat?: string | null, star?: boolean }) {
  return <>
    {habitat && <g>
      <defs><clipPath id={uid + 'clip'}><circle cx="100" cy="100" r="100"/></clipPath></defs>
      <g clipPath={`url(#${uid}clip)`}>{habitatArt(habitat, uid)}</g>
    </g>}
    {star && <circle cx="100" cy="100" r="98" fill="#fcd34d" fillOpacity=".3" stroke="#fcd34d" strokeWidth="4" />}
  </>
}

export function PortraitWardrobe({ species, equipped, uid }: {
  species: PetSpecies, equipped: Partial<PetEquipped>, uid: string
}) {
  const { hat, accessory } = equipped
  const { eyes: [x, y, tilt, distance], hat: [hx, hy, angle, scale], neck: [nx, ny] } = fit[species]
  return <>
    <Materials uid={uid}/>
    {hat && <g data-item={hat} transform={`translate(${hx} ${hy}) rotate(${angle}) scale(${scale})`}>
      <Headwear id={hat} uid={uid}/>
    </g>}
    {accessory && (FACE_ACCESSORIES.has(accessory)
      ? <g data-item={accessory} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${distance / (accessory === 'sunglasses' ? 32 : 28)})`}>
          <Glasses id={accessory} uid={uid}/>
        </g>
      : <g data-item={accessory} transform={`translate(${nx} ${ny}) scale(${accessory === 'bowtie' ? 1 : 6})`}>
          <Collar id={accessory} uid={uid}/>
        </g>)}
  </>
}
