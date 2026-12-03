'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'

import type { Product } from '@/lib/types'

export const COLOUR_GROUP_NAME = 'اللون'

export const COLOUR_EXIT_MS = 420
export const COLOUR_HOLD_MS = 90
export const COLOUR_ENTER_MS = 480

const SWIPE_THRESHOLD_PX = 48

export type ColourSwapPhase = 'idle' | 'out' | 'hold' | 'in'

type PointerStart = {
  pointerId: number
  x: number
  y: number
}

type UseColourSwapOptions = {
  colours: string[]
  initialColour?: string
}

export function getColourOptions(product: Product): string[] {
  const group = product.variants?.find(
    (variantGroup) => variantGroup.name === COLOUR_GROUP_NAME,
  )

  return group ? [...group.options] : []
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function pickInitialColour(colours: string[], initialColour?: string) {
  if (initialColour && colours.includes(initialColour)) return initialColour
  return colours[0] ?? ''
}

export function useColourSwap({
  colours,
  initialColour,
}: UseColourSwapOptions) {
  const startingColour = pickInitialColour(colours, initialColour)

  const [targetColour, setTargetColour] = useState(startingColour)
  const [displayedColour, setDisplayedColour] = useState(startingColour)
  const [phase, setPhase] = useState<ColourSwapPhase>('idle')
  const [isRtl, setIsRtl] = useState(true)

  const timersRef = useRef<number[]>([])
  const busyRef = useRef(false)
  const displayedRef = useRef(startingColour)
  const pointerStartRef = useRef<PointerStart | null>(null)

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer))
    timersRef.current = []
  }, [])

  useEffect(() => {
    const documentDirection = document.documentElement.getAttribute('dir')
    setIsRtl(documentDirection !== 'ltr')
  }, [])

  useEffect(() => {
    return () => {
      clearTimers()
    }
  }, [clearTimers])

  useEffect(() => {
    if (colours.length === 0) return
    if (colours.includes(displayedRef.current)) return

    clearTimers()
    busyRef.current = false

    const fallback = colours[0]
    displayedRef.current = fallback
    setDisplayedColour(fallback)
    setTargetColour(fallback)
    setPhase('idle')
  }, [colours, clearTimers])

  const selectColour = useCallback(
    (colour: string) => {
      if (!colours.includes(colour)) return
      if (busyRef.current) return
      if (colour === displayedRef.current) return

      busyRef.current = true
      setTargetColour(colour)

      if (prefersReducedMotion()) {
        displayedRef.current = colour
        setDisplayedColour(colour)
        setPhase('idle')
        busyRef.current = false
        return
      }

      clearTimers()
      setPhase('out')

      timersRef.current.push(
        window.setTimeout(() => {
          setPhase('hold')
        }, COLOUR_EXIT_MS),
      )

      timersRef.current.push(
        window.setTimeout(() => {
          displayedRef.current = colour
          setDisplayedColour(colour)
          setPhase('in')
        }, COLOUR_EXIT_MS + COLOUR_HOLD_MS),
      )

      timersRef.current.push(
        window.setTimeout(() => {
          setPhase('idle')
          busyRef.current = false
          timersRef.current = []
        }, COLOUR_EXIT_MS + COLOUR_HOLD_MS + COLOUR_ENTER_MS),
      )
    },
    [colours, clearTimers],
  )

  const stepColour = useCallback(
    (amount: -1 | 1) => {
      if (colours.length < 2) return

      const currentIndex = Math.max(colours.indexOf(displayedRef.current), 0)
      const nextIndex =
        (currentIndex + amount + colours.length) % colours.length

      selectColour(colours[nextIndex])
    },
    [colours, selectColour],
  )

  const nextColour = useCallback(() => stepColour(1), [stepColour])
  const previousColour = useCallback(() => stepColour(-1), [stepColour])

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse') return

      pointerStartRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      }
    },
    [],
  )

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const start = pointerStartRef.current
      pointerStartRef.current = null

      if (!start || start.pointerId !== event.pointerId) return
      if (colours.length < 2) return

      const deltaX = event.clientX - start.x
      const deltaY = event.clientY - start.y

      const isHorizontalGesture =
        Math.abs(deltaX) > Math.abs(deltaY) &&
        Math.abs(deltaX) >= SWIPE_THRESHOLD_PX

      if (!isHorizontalGesture) return

      const forward = isRtl ? deltaX > 0 : deltaX < 0
      stepColour(forward ? 1 : -1)
    },
    [colours.length, isRtl, stepColour],
  )

  const onPointerCancel = useCallback(() => {
    pointerStartRef.current = null
  }, [])

  const className =
    phase === 'out'
      ? 'atlas-swap atlas-swap--out'
      : phase === 'hold'
        ? 'atlas-swap atlas-swap--hidden'
        : phase === 'in'
          ? 'atlas-swap atlas-swap--in'
          : 'atlas-swap'

  return {
    targetColour,
    displayedColour,
    phase,
    busy: phase !== 'idle',
    hasMultipleColours: colours.length > 1,
    className,
    selectColour,
    nextColour,
    previousColour,
    swipeHandlers: {
      onPointerDown,
      onPointerUp,
      onPointerCancel,
    },
  }
}
