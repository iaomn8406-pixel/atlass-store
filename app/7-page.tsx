import Link from 'next/link'

import { Logo } from '@/components/brand/logo'
import type { GalleryAsset } from '@/components/product/gallery-piece'
import { RailProductSection } from '@/components/rail/rail-product-section'
import { RailWrapper } from '@/components/rail/rail-wrapper'
import type { RailItem } from '@/components/rail/rail'
import { getProductBySlug } from '@/lib/catalog'
import { getRoom, type RoomPiece } from '@/lib/room'

/* ============================================================
   الرئيسية — بروتوتايب HALE Rail (المرحلة 3)
   ------------------------------------------------------------
   النطاق: تيشيرت لويفي فقط + رف القطع الجاهزة.
   مفيش تعميم على أي صفحة تانية قبل الموافقة.

   اللي ما اتغيّرش خالص:
   • getRoom() و lib/room.ts
   • getProductBySlug() و lib/catalog.ts
   • منطق السلة و Meta و API و قاعدة البيانات
   • أي رابط موجود

   الواجهة القديمة (VirtualStore) محفوظة في تاريخ git وفي
   components/store/virtual-store.tsx، ما اتحذفتش.
   ============================================================ */

export const revalidate = 3600

const PILOT_SLUG = 'loewe-mens-tshirt'
const PILOT_ID = 'atl-loewe'

/** RoomPiece فيه كل حقول GalleryAsset بالفعل */
function pieceToAsset(piece: RoomPiece): GalleryAsset {
  return {
    src: piece.src,
    shadow: piece.shadow,
    w: piece.w,
    h: piece.h,
    hookX: piece.hookX,
  }
}

export default async function HomePage() {
  const room = await getRoom()

  /* كل القطع الجاهزة في الأوضة، بترتيب الزونات */
  const allPieces: RoomPiece[] = room.zones.flatMap((zone) => zone.pieces)

  /* --- قطع لويفي: لون → صورة رف --- */
  const pilotPieces = allPieces.filter(
    (piece) => piece.productId === PILOT_ID,
  )

  const pilotAssetsByColour: Record<string, GalleryAsset> = {}

  for (const piece of pilotPieces) {
    pilotAssetsByColour[piece.color ?? 'default'] = pieceToAsset(piece)
  }

  /* المنتج الكامل (فيه shortDescription و badge و variants) */
  const pilotProduct = await getProductBySlug(PILOT_SLUG).catch(() => null)

  const pilotReady =
    pilotProduct !== null && Object.keys(pilotAssetsByColour).length > 0

  /* --- قطع الرف الكامل --- */
  const railItems: RailItem[] = allPieces.map((piece) => {
    const product = room.products[piece.productId]

    return {
      slug: piece.id,
      name: product
        ? piece.color
          ? `${product.name} — ${piece.color}`
          : product.name
        : 'قطعة',
      asset: pieceToAsset(piece),
    }
  })

  /* --- بيانات منظّمة لجوجل: نفس منتجات الأوضة --- */
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'ATLAS Store',
    itemListElement: Object.values(room.products).map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: product.name,
      url: `/product/${product.slug}`,
    })),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
      />

      <div className="atlas-rail-page">
        <div className="atlas-rail-page__shell">
          <header className="atlas-rail-page__header">
            <div className="atlas-rail-page__brand">
              <Logo size="md" variant="full" />
            </div>

            <nav
              className="atlas-rail-page__navigation"
              aria-label="التنقل الرئيسي"
            >
              <Link href="/shop" className="atlas-rail-page__nav-link">
                المتجر
              </Link>

              <Link
                href="/category/tshirts"
                className="atlas-rail-page__nav-link"
              >
                تيشرتات
              </Link>

              <Link
                href="/category/sets"
                className="atlas-rail-page__nav-link"
              >
                أطقم
              </Link>

              <Link
                href="/category/abayas"
                className="atlas-rail-page__nav-link"
              >
                عبايات
              </Link>
            </nav>
          </header>

          <main className="atlas-rail-page__main" id="main-content">
            <div>
              <p className="atlas-rail-page__eyebrow">صالة عرض ATLAS</p>

              <h1 className="atlas-rail-page__heading">
                قطع معلّقة، تختارها زي ما انت في المحل
              </h1>

              <p className="atlas-rail-page__intro">
                مرّر لأسفل تتنقّل بين القطع على الرف، واسحب يمين أو شمال فوق
                القطعة تبدّل لونها.
              </p>
            </div>

            {/* ============================================
                القطعة التجريبية: تيشيرت لويفي + بياناته
                ============================================ */}
            {pilotReady ? (
              <section aria-label="القطعة المميزة">
                <RailProductSection
                  product={pilotProduct!}
                  assetsByColour={pilotAssetsByColour}
                  eyebrow="القطعة المميزة"
                />
              </section>
            ) : (
              <section aria-label="القطعة المميزة">
                <p className="atlas-rail__empty-message">
                  القطعة التجريبية غير متاحة: تأكد من وجود صور رف للمنتج
                  {' '}
                  {PILOT_SLUG}
                  {' '}
                  في بيانات الأوضة.
                </p>
              </section>
            )}

            {/* ============================================
                الرف الكامل: كل القطع الجاهزة
                ============================================ */}
            {railItems.length > 0 ? (
              <section aria-label="رف القطع الجاهزة">
                <p className="atlas-rail-page__eyebrow">الرف</p>

                <RailWrapper
                  items={railItems}
                  ariaLabel="رف قطع ATLAS"
                />
              </section>
            ) : null}
          </main>
        </div>
      </div>
    </>
  )
}
