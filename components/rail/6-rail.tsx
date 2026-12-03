'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'

import type { GalleryAsset } from '@/components/product/gallery-piece'
import { RailPiece } from './rail-piece'

export type RailItem = {
  slug: string
  name: string
  asset: GalleryAsset
}

type RailProps = {
  items: RailItem[]
  active: number
  onActiveChange: (index: number) => void
  className?: string
  ariaLabel?: string
}

type PointerStart = {
  pointerId: number
  x: number
  y: number
}

const TRAVEL_DURATION_MS = 620
const WHEEL_THRESHOLD = 60
const VERTICAL_SWIPE_THRESHOLD = 52

function clampIndex(index: number, itemCount: number) {
  if (itemCount <= 0) return 0
  return Math.min(Math.max(index, 0), itemCount - 1)
}

export function Rail({
  items,
  active,
  onActiveChange,
  className = '',
  ariaLabel = 'رف المنتجات',
}: RailProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const transitionLockedRef = useRef(false)
  const transitionTimerRef = useRef<number | null>(null)
  const wheelAmountRef = useRef(0)
  const pointerStartRef = useRef<PointerStart | null>(null)

  const [isRtl, setIsRtl] = useState(true)

  const safeActive = clampIndex(active, items.length)
  const activeItem = items[safeActive]

  useEffect(() => {
    const documentDirection = document.documentElement.getAttribute('dir')
    setIsRtl(documentDirection !== 'ltr')
  }, [])

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (items.length === 0) return

    const nextSafeActive = clampIndex(active, items.length)

    if (nextSafeActive !== active) {
      onActiveChange(nextSafeActive)
    }
  }, [active, items.length, onActiveChange])

  const unlockTransition = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current)
    }

    transitionTimerRef.current = window.setTimeout(() => {
      transitionLockedRef.current = false
      transitionTimerRef.current = null
    }, TRAVEL_DURATION_MS)
  }, [])

  const moveTo = useCallback(
    (nextIndex: number) => {
      if (items.length === 0 || transitionLockedRef.current) return

      const safeNextIndex = clampIndex(nextIndex, items.length)

      if (safeNextIndex === safeActive) return

      transitionLockedRef.current = true
      onActiveChange(safeNextIndex)
      unlockTransition()
    },
    [
      items.length,
      onActiveChange,
      safeActive,
      unlockTransition,
    ],
  )

  const moveBy = useCallback(
    (amount: -1 | 1) => {
      moveTo(safeActive + amount)
    },
    [moveTo, safeActive],
  )

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    const handleWheel = (event: WheelEvent) => {
      /*
       * الرف يستجيب للتمرير الرأسي فقط.
       * التمرير أو السحب الأفقي يظل متاحاً لمكوّن تغيير اللون.
       */
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return

      const movingForward = event.deltaY > 0
      const atFirstItem = safeActive === 0
      const atLastItem = safeActive === items.length - 1

      /*
       * عند أول وآخر قطعة نترك الصفحة تكمل تمريرها الطبيعي،
       * بدلاً من حبس المستخدم داخل الرف.
       */
      if (
        (movingForward && atLastItem) ||
        (!movingForward && atFirstItem)
      ) {
        wheelAmountRef.current = 0
        return
      }

      event.preventDefault()

      if (transitionLockedRef.current) return

      wheelAmountRef.current += event.deltaY

      if (Math.abs(wheelAmountRef.current) < WHEEL_THRESHOLD) return

      moveBy(wheelAmountRef.current > 0 ? 1 : -1)
      wheelAmountRef.current = 0
    }

    root.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      root.removeEventListener('wheel', handleWheel)
    }
  }, [items.length, moveBy, safeActive])

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (items.length === 0) return

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          moveBy(1)
          break

        case 'ArrowUp':
          event.preventDefault()
          moveBy(-1)
          break

        case 'ArrowLeft':
          event.preventDefault()
          moveBy(isRtl ? 1 : -1)
          break

        case 'ArrowRight':
          event.preventDefault()
          moveBy(isRtl ? -1 : 1)
          break

        case 'Home':
          event.preventDefault()
          moveTo(0)
          break

        case 'End':
          event.preventDefault()
          moveTo(items.length - 1)
          break

        default:
          break
      }
    },
    [isRtl, items.length, moveBy, moveTo],
  )

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    /*
     * الماوس له عجلة وأسهم، لذلك السحب هنا مخصص للمس والقلم.
     * السحب الأفقي لا يغيّر المنتج.
     */
    if (event.pointerType === 'mouse') return

    pointerStartRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    }
  }

  const handlePointerUp = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const start = pointerStartRef.current

    pointerStartRef.current = null

    if (!start || start.pointerId !== event.pointerId) return

    const deltaX = event.clientX - start.x
    const deltaY = event.clientY - start.y

    const isVerticalGesture =
      Math.abs(deltaY) > Math.abs(deltaX) &&
      Math.abs(deltaY) >= VERTICAL_SWIPE_THRESHOLD

    /* على الموبايل الصفحة بتاخد السحب الرأسي للتمرير (pan-y)، فبنقبل
       السحب الأفقي كمان: شمال = القطعة التالية */
    const isHorizontalGesture =
      Math.abs(deltaX) > Math.abs(deltaY) &&
      Math.abs(deltaX) >= VERTICAL_SWIPE_THRESHOLD

    if (!isVerticalGesture && !isHorizontalGesture) return

    const movingForward = isVerticalGesture ? deltaY < 0 : deltaX < 0
    const atFirstItem = safeActive === 0
    const atLastItem = safeActive === items.length - 1

    if (
      (movingForward && atLastItem) ||
      (!movingForward && atFirstItem)
    ) {
      return
    }

    moveBy(movingForward ? 1 : -1)
  }

  const handlePointerCancel = () => {
    pointerStartRef.current = null
  }

  const renderedItems = useMemo(
    () =>
      items.map((item, index) => ({
        item,
        index,
        depth: index - safeActive,
      })),
    [items, safeActive],
  )

  const rootStyle = {
    '--rail-direction': isRtl ? -1 : 1,
  } as CSSProperties

  if (items.length === 0) {
    return (
      <div
        className={`atlas-rail atlas-rail--empty ${className}`.trim()}
        aria-label={ariaLabel}
      >
        <p className="atlas-rail__empty-message">
          لا توجد قطع جاهزة للعرض على الرف حالياً.
        </p>
      </div>
    )
  }

  return (
    <div
      ref={rootRef}
      className={`atlas-rail ${className}`.trim()}
      style={rootStyle}
      role="listbox"
      aria-label={ariaLabel}
      aria-activedescendant={
        activeItem ? `atlas-rail-item-${activeItem.slug}` : undefined
      }
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      <div className="atlas-rail__bar" aria-hidden="true">
        <span className="atlas-rail__bar-highlight" />
      </div>

      <div className="atlas-rail__stage">
        {renderedItems.map(({ item, index, depth }) => (
          <RailPiece
            key={item.slug}
            id={`atlas-rail-item-${item.slug}`}
            item={item}
            depth={depth}
            active={index === safeActive}
            onSelect={() => moveTo(index)}
          />
        ))}
      </div>

      <div
        className="atlas-rail__counter"
        dir="ltr"
        aria-label={`القطعة ${safeActive + 1} من ${items.length}`}
      >
        <span>
          {String(safeActive + 1).padStart(2, '0')}
        </span>

        <span aria-hidden="true"> / </span>

        <span>
          {String(items.length).padStart(2, '0')}
        </span>
      </div>

      <div className="atlas-rail__instructions">
        <span className="atlas-rail__instruction atlas-rail__instruction--desktop">
          مرّر لأسفل أو استخدم الأسهم للتنقل
        </span>

        <span className="atlas-rail__instruction atlas-rail__instruction--mobile">
          اسحب يمين أو شمال للتنقل بين القطع
        </span>
      </div>
    </div>
  )
}
