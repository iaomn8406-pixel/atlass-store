'use client'

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'

import type { RailItem } from './rail'

type RailPieceProps = {
  id: string
  item: RailItem
  depth: number
  active: boolean
  onSelect: () => void
}

const FADE_BY_DEPTH = [1, 0.82, 0.64, 0.46, 0.3]
const BLUR_BY_DEPTH = [0, 0.4, 1.2, 2.2, 3.4]
const SCALE_BY_DEPTH = [1, 0.94, 0.88, 0.82, 0.76]

const MAX_VISIBLE_DEPTH = 4
const SWING_MIN_INTERVAL_MS = 700

function readDepthValue(values: number[], depth: number) {
  const clamped = Math.min(Math.max(depth, 0), values.length - 1)
  return values[clamped]
}

export function RailPiece({
  id,
  item,
  depth,
  active,
  onSelect,
}: RailPieceProps) {
  const [swingKey, setSwingKey] = useState(0)
  const lastSwingRef = useRef(0)

  useEffect(() => {
    if (!active) return

    const now =
      typeof performance !== 'undefined' ? performance.now() : Date.now()

    if (now - lastSwingRef.current < SWING_MIN_INTERVAL_MS) return

    lastSwingRef.current = now
    setSwingKey((current) => current + 1)
  }, [active])

  const absoluteDepth = Math.abs(depth)
  const cappedDepth = Math.min(absoluteDepth, MAX_VISIBLE_DEPTH)

  const isHidden = depth < -1 || depth > MAX_VISIBLE_DEPTH

  const fade = isHidden ? 0 : readDepthValue(FADE_BY_DEPTH, cappedDepth)
  const blur = readDepthValue(BLUR_BY_DEPTH, cappedDepth)
  const scale = readDepthValue(SCALE_BY_DEPTH, cappedDepth)

  const pieceStyle = {
    '--piece-depth': depth,
    '--piece-abs-depth': cappedDepth,
    '--piece-fade': fade,
    '--piece-blur': `${blur}px`,
    '--piece-scale': scale,
    zIndex: 50 - cappedDepth,
  } as CSSProperties

  const hangerStyle = {
    left: `${item.asset.hookX * 100}%`,
  } as CSSProperties

  return (
    <button
      id={id}
      type="button"
      className="atlas-piece"
      data-active={active ? 'true' : 'false'}
      data-hidden={isHidden ? 'true' : 'false'}
      style={pieceStyle}
      role="option"
      aria-selected={active ? 'true' : 'false'}
      aria-label={item.name}
      tabIndex={active ? 0 : -1}
      disabled={isHidden}
      onClick={() => {
        if (!active && !isHidden) {
          onSelect()
        }
      }}
    >
      <span key={swingKey} className="atlas-piece__rig">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="atlas-piece__shadow"
          src={item.asset.shadow}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable={false}
        />

        <Hanger style={hangerStyle} />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="atlas-piece__image"
          src={item.asset.src}
          alt={active ? item.name : ''}
          width={item.asset.w}
          height={item.asset.h}
          loading={cappedDepth > 2 ? 'lazy' : 'eager'}
          decoding="async"
          draggable={false}
        />
      </span>
    </button>
  )
}

function Hanger({ style }: { style: CSSProperties }) {
  return (
    <svg
      className="atlas-piece__hanger"
      viewBox="0 0 200 74"
      aria-hidden="true"
      style={style}
    >
      <defs>
        <linearGradient id="atlas-hanger-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9a86c" />
          <stop offset="0.55" stopColor="#b9814a" />
          <stop offset="1" stopColor="#8f5f31" />
        </linearGradient>

        <linearGradient id="atlas-hanger-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7c828b" />
          <stop offset="0.5" stopColor="#c9cdd2" />
          <stop offset="1" stopColor="#7c828b" />
        </linearGradient>
      </defs>

      <path
        d="M100 40 V22 C100 10 92 3 83 3 C74 3 68 9 68 16"
        stroke="url(#atlas-hanger-metal)"
        strokeWidth="3.4"
        strokeLinecap="round"
        fill="none"
      />

      <path
        d="M8 66 C40 52 72 40 100 38 C128 40 160 52 192 66 C193 70 190 73 186 72 C156 62 128 52 100 51 C72 52 44 62 14 72 C10 73 7 70 8 66 Z"
        fill="url(#atlas-hanger-wood)"
      />
    </svg>
  )
}
