'use client'

import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

import type { GalleryAsset } from '@/components/product/gallery-piece'
import {
  getColourOptions,
  useColourSwap,
} from '@/components/rail/use-colour-swap'
import type { Product } from '@/lib/types'

/* ============================================================
   بطاقة المنتج في عالم الرف (بروتوتايب تيشيرت لويفي)
   ------------------------------------------------------------
   • الصورة المعلّقة على الشمال/اليمين حسب المقاس، والبيانات جنبها.
   • تبديل اللون: بالأزرار أو بالسحب يمين/شمال فوق الصورة فقط.
   • الصورة + السعر + المقاسات بيتبدّلوا في لحظة واحدة بعد ما
     القطعة القديمة تخرج تمامًا (useColourSwap).
   • الأسماء كلها من lib/types.ts: name, shortDescription, price,
     compareAtPrice, variants, inStock, badge, sku, vendoor.
   • مفيش أي منطق سلة هنا. زرار السلة الحقيقي بيتبعت من الصفحة
     في addToCartSlot، ومعاه المتغيرات المختارة بنفس شكل
     CartItem.selectedVariants: { "اللون": "...", "المقاس": "..." }.
   ============================================================ */

export const SIZE_GROUP_NAME = 'المقاس'
export const COLOUR_GROUP_NAME = 'اللون'

/** ألوان الدواير جنب اسم اللون. الاسم بيتعرض نصًا دايمًا. */
const SWATCH_BY_NAME: Record<string, string> = {
  'أبيض': '#f6f5f2',
  'ابيض': '#f6f5f2',
  'اسود': '#14171f',
  'أسود': '#14171f',
  'بيج': '#d9c5a3',
  'كحلي': '#15264d',
  'زيتي': '#5a6b3a',
  'أحمر': '#b3262c',
  'احمر': '#b3262c',
  'أصفر': '#e3c23a',
  'اصفر': '#e3c23a',
  'رمادي': '#8d9299',
  'بترولي': '#1f5f6b',
}

export type ProductRailSelection = {
  product: Product
  selectedVariants: Record<string, string>
  /** true لو مجموعة المقاس موجودة ولسه ما اتختارش مقاس */
  needsSize: boolean
}

type ProductRailDetailProps = {
  product: Product
  /**
   * صورة الرف لكل لون. المفتاح = اسم اللون كما في variants.
   * لو المنتج مالوش ألوان استخدم المفتاح 'default'.
   */
  assetsByColour: Record<string, GalleryAsset>
  /**
   * زرار السلة الموجود في المشروع. بياخد الاختيار الحالي
   * ويرجّع العنصر. لو مش متبعت بيتعرض زرار شكلي معطّل.
   */
  addToCartSlot?: (selection: ProductRailSelection) => ReactNode
  /** يظهر كسطر صغير فوق الاسم في الرئيسية */
  eyebrow?: string
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('en-EG', {
    maximumFractionDigits: 0,
  }).format(value)
}

export function ProductRailDetail({
  product,
  assetsByColour,
  addToCartSlot,
  eyebrow,
}: ProductRailDetailProps) {
  const colours = useMemo(() => getColourOptions(product), [product])

  const sizes = useMemo(() => {
    const group = product.variants?.find(
      (variantGroup) => variantGroup.name === SIZE_GROUP_NAME,
    )
    return group ? [...group.options] : []
  }, [product])

  const swap = useColourSwap({ colours })

  /* المقاس المختار: أول مقاس متاح للّون المعروض */
  const [selectedSize, setSelectedSize] = useState<string>('')

  /*
   * لو فيه ربط فيندور، المقاسات المتاحة لكل لون موجودة في
   * product.vendoor.variants[colour]. لو مش موجود نعتبر كل
   * المقاسات متاحة. مفيش تخمين لمقاس مش في البيانات.
   */
  const availableSizes = useMemo(() => {
    const vendoorSizes = product.vendoor?.variants?.[swap.displayedColour]
    if (!vendoorSizes || vendoorSizes.length === 0) return sizes
    return sizes.filter((size) => vendoorSizes.includes(size))
  }, [product.vendoor, sizes, swap.displayedColour])

  useEffect(() => {
    if (sizes.length === 0) return
    if (availableSizes.includes(selectedSize)) return
    setSelectedSize(availableSizes[0] ?? '')
  }, [availableSizes, selectedSize, sizes.length])

  const asset =
    (colours.length > 0
      ? assetsByColour[swap.displayedColour]
      : assetsByColour.default) ?? null

  const inStock = product.inStock !== false

  const selectedVariants = useMemo(() => {
    const result: Record<string, string> = {}
    if (colours.length > 0 && swap.displayedColour) {
      result[COLOUR_GROUP_NAME] = swap.displayedColour
    }
    if (sizes.length > 0 && selectedSize) {
      result[SIZE_GROUP_NAME] = selectedSize
    }
    return result
  }, [colours.length, selectedSize, sizes.length, swap.displayedColour])

  const selection: ProductRailSelection = {
    product,
    selectedVariants,
    needsSize: sizes.length > 0 && !selectedSize,
  }

  const hasCompare =
    typeof product.compareAtPrice === 'number' &&
    product.compareAtPrice > product.price

  const savingPercent = hasCompare
    ? Math.round(
        ((product.compareAtPrice! - product.price) /
          product.compareAtPrice!) *
          100,
      )
    : 0

  return (
    <div className="atlas-rail-page__workspace">
      {/* ---------------- القطعة المعلّقة ---------------- */}
      <div className="atlas-rail-page__rail-column">
        <div
          className="atlas-product-stage atlas-colour-swipe-area"
          aria-busy={swap.busy ? 'true' : 'false'}
          {...swap.swipeHandlers}
        >
          <div className="atlas-product-stage__bar" aria-hidden="true" />

          {asset ? (
            <div className="atlas-product-stage__piece">
              <div
                key={swap.displayedColour}
                className={`atlas-product-stage__piece-rig ${swap.className}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="atlas-product-stage__shadow"
                  src={asset.shadow}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  draggable={false}
                />

                <StageHanger
                  style={{ left: `${asset.hookX * 100}%` } as CSSProperties}
                />

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="atlas-product-stage__image"
                  src={asset.src}
                  alt={
                    colours.length > 0
                      ? `${product.name} — ${swap.displayedColour}`
                      : product.name
                  }
                  width={asset.w}
                  height={asset.h}
                  decoding="async"
                  draggable={false}
                />
              </div>
            </div>
          ) : (
            <p className="atlas-rail__empty-message">
              لا توجد صورة رف جاهزة لهذا اللون بعد.
            </p>
          )}

          {swap.hasMultipleColours ? (
            <p className="atlas-product-stage__swipe-hint">
              اسحب يمين أو شمال فوق القطعة لتغيير اللون
            </p>
          ) : null}
        </div>
      </div>

      {/* ---------------- البيانات ---------------- */}
      <div className="atlas-rail-page__details-column">
        <article className="atlas-product-detail">
          <div className="atlas-product-detail__body">
            {eyebrow ? (
              <p className="atlas-rail-page__eyebrow">{eyebrow}</p>
            ) : null}

            {product.badge ? (
              <span className="atlas-product-detail__badge">
                {product.badge}
              </span>
            ) : null}

            <h1 className="atlas-product-detail__title">{product.name}</h1>

            {product.shortDescription ? (
              <p className="atlas-product-detail__description">
                {product.shortDescription}
              </p>
            ) : null}

            <div className="atlas-product-detail__price-row">
              <span className="atlas-product-detail__price">
                <span>{formatPrice(product.price)}</span>
                <span className="atlas-product-detail__currency">ج.م</span>
              </span>

              {hasCompare ? (
                <>
                  <span className="atlas-product-detail__compare-price">
                    {formatPrice(product.compareAtPrice!)}
                  </span>
                  <span className="atlas-product-detail__saving">
                    وفّر {savingPercent}٪
                  </span>
                </>
              ) : null}
            </div>

            <hr className="atlas-product-detail__divider" />

            <div className="atlas-product-detail__options">
              {colours.length > 0 ? (
                <fieldset
                  className="atlas-product-detail__group"
                  disabled={swap.busy}
                >
                  <legend className="atlas-product-detail__legend">
                    <span>{COLOUR_GROUP_NAME}</span>
                    <span className="atlas-product-detail__selected-value">
                      {swap.displayedColour}
                    </span>
                  </legend>

                  <div
                    className="atlas-product-detail__choice-list"
                    role="radiogroup"
                    aria-label={COLOUR_GROUP_NAME}
                  >
                    {colours.map((colour) => {
                      const selected = colour === swap.targetColour
                      return (
                        <button
                          key={colour}
                          type="button"
                          role="radio"
                          aria-checked={selected ? 'true' : 'false'}
                          className="atlas-product-detail__choice atlas-product-detail__colour-choice"
                          data-selected={selected ? 'true' : 'false'}
                          onClick={() => swap.selectColour(colour)}
                        >
                          <span
                            className="atlas-product-detail__colour-dot"
                            aria-hidden="true"
                            style={
                              {
                                '--atlas-colour-swatch':
                                  SWATCH_BY_NAME[colour] ?? '#dedbd3',
                              } as CSSProperties
                            }
                          />
                          <span>{colour}</span>
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              ) : null}

              {sizes.length > 0 ? (
                <fieldset className="atlas-product-detail__group">
                  <legend className="atlas-product-detail__legend">
                    <span>{SIZE_GROUP_NAME}</span>
                    <span className="atlas-product-detail__selected-value">
                      {selectedSize || '—'}
                    </span>
                  </legend>

                  <div
                    className="atlas-product-detail__choice-list"
                    role="radiogroup"
                    aria-label={SIZE_GROUP_NAME}
                    dir="ltr"
                  >
                    {sizes.map((size) => {
                      const available = availableSizes.includes(size)
                      const selected = size === selectedSize
                      return (
                        <button
                          key={size}
                          type="button"
                          role="radio"
                          aria-checked={selected ? 'true' : 'false'}
                          className="atlas-product-detail__choice"
                          data-selected={selected ? 'true' : 'false'}
                          disabled={!available}
                          onClick={() => setSelectedSize(size)}
                        >
                          {size}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              ) : null}
            </div>

            <p
              className="atlas-product-detail__status"
              data-stock={inStock ? 'true' : 'false'}
            >
              {inStock ? 'متوفر' : 'غير متوفر حاليًا'}
            </p>

            <div className="atlas-product-detail__action">
              {addToCartSlot ? (
                addToCartSlot(selection)
              ) : (
                <button
                  type="button"
                  className="atlas-product-detail__add-button"
                  disabled
                  title="زرار السلة الحقيقي لسه ما اتوصلش من الصفحة"
                >
                  أضف إلى السلة
                </button>
              )}

              {product.sku ? (
                <p className="atlas-product-detail__hint" dir="ltr">
                  {product.sku}
                </p>
              ) : null}
            </div>
          </div>
        </article>
      </div>
    </div>
  )
}

/* نفس شماعة الرف، بمعرّفات تدرّج مختلفة عشان ما تتضاربش مع rail-piece */
function StageHanger({ style }: { style: CSSProperties }) {
  return (
    <svg
      className="atlas-product-stage__hanger"
      viewBox="0 0 200 74"
      aria-hidden="true"
      style={style}
    >
      <defs>
        <linearGradient id="atlas-stage-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9a86c" />
          <stop offset="0.55" stopColor="#b9814a" />
          <stop offset="1" stopColor="#8f5f31" />
        </linearGradient>
        <linearGradient id="atlas-stage-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7c828b" />
          <stop offset="0.5" stopColor="#c9cdd2" />
          <stop offset="1" stopColor="#7c828b" />
        </linearGradient>
      </defs>

      <path
        d="M100 40 V22 C100 10 92 3 83 3 C74 3 68 9 68 16"
        stroke="url(#atlas-stage-metal)"
        strokeWidth="3.4"
        strokeLinecap="round"
        fill="none"
      />

      <path
        d="M8 66 C40 52 72 40 100 38 C128 40 160 52 192 66 C193 70 190 73 186 72 C156 62 128 52 100 51 C72 52 44 62 14 72 C10 73 7 70 8 66 Z"
        fill="url(#atlas-stage-wood)"
      />
    </svg>
  )
}
