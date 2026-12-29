import path from 'node:path'
import sharp from 'sharp'
import { PortraitBackdrop, PortraitWardrobe, portraitScale } from '@/components/pets/portrait-wardrobe'
import type { PetSpecies, PetStage } from '@/lib/pets/catalog'
import type { PetEquipped } from '@/lib/pets/unlocks'
import { svgToString } from '@/lib/pets/svg-string'

// sharp's types are `export =`, so its namespace isn't reachable through the default import.
type OverlayOptions = Parameters<ReturnType<typeof sharp>['composite']>[0][number]

// The route validates species against the catalog before any filesystem access.
export async function softPortrait(species: PetSpecies, stage: PetStage, equipped: Partial<PetEquipped>, star: boolean, size: number) {
  const width = Math.round(size * portraitScale(equipped.hat, stage))
  const left = Math.floor((size - width) / 2)
  const top = size - width
  const source = path.join(process.cwd(), 'components/pets/portraits', species + '.png')
  const portrait = await sharp(source).resize(width, width).png().toBuffer()
  const background = svgToString(
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 200 200">
      <PortraitBackdrop uid="bg" habitat={equipped.habitat} star={star}/>
    </svg>
  )
  const layers: OverlayOptions[] = [{ input: portrait, top, left }]
  if (equipped.hat || equipped.accessory) {
    const wardrobe = svgToString(
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size}>
        <g transform={`translate(${left} ${top}) scale(${width / 1254})`}>
          <PortraitWardrobe species={species} equipped={equipped} uid="pet"/>
        </g>
      </svg>
    )
    layers.push({ input: Buffer.from(wardrobe) })
  }
  return sharp(Buffer.from(background)).composite(layers).png().toBuffer()
}
