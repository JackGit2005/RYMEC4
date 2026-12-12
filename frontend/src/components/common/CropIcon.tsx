import type { CropId } from '@/config/catalog'
import { cn } from '@/lib/utils'

const SYMBOLS: Record<CropId, string> = {
  tomato:'🍅', onion:'🧅', potato:'🥔', brinjal:'🍆', cabbage:'🥬', cauliflower:'🥦',
  carrot:'🥕', beans:'🫘', capsicum:'🫑', green_chilli:'🌶️', ladies_finger:'🥬',
  cucumber:'🥒', bitter_gourd:'🥒', bottle_gourd:'🥒', ridge_gourd:'🥒', pumpkin:'🎃',
  beetroot:'🫜', radish:'🫜', drumstick:'🌿', spinach:'🥬', peas_wet:'🫛',
  sweet_potato:'🍠', cluster_beans:'🫘', snake_gourd:'🥒', ash_gourd:'🎃',
  amaranthus:'🥬', garlic:'🧄', ginger:'🫚', turnip:'🫜',
  banana:'🍌', mango:'🥭', papaya:'🍈', orange:'🍊', apple:'🍎', grapes:'🍇',
  pomegranate:'ザ', guava:'🍐', pineapple:'🍍', watermelon:'🍉', lemon:'🍋', lime:'🍋',
  chikoo:'🥝', jackfruit:'🍈', coconut:'🥥', tender_coconut:'🥥', sweet_lime:'🍊', amla:'🟢',
}

export function CropIcon({ crop, className }: { crop: CropId; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('inline-flex size-10 shrink-0 items-center justify-center text-3xl leading-none', className)}>
      {SYMBOLS[crop]}
    </span>
  )
}
