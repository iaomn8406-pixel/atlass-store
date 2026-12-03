'use client'

import { useState } from 'react'

import { Rail, type RailItem } from './rail'

export function RailWrapper({
  items,
  initialIndex = 0,
  ariaLabel,
}: {
  items: RailItem[]
  initialIndex?: number
  ariaLabel?: string
}) {
  const [activeIndex, setActiveIndex] = useState(initialIndex)

  return (
    <Rail
      items={items}
      active={activeIndex}
      onActiveChange={setActiveIndex}
      ariaLabel={ariaLabel}
    />
  )
}
