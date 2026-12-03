'use client'

import { AddToCartButton } from '@/components/product/add-to-cart-button'
import {
  ProductRailDetail,
  type ProductRailSelection,
} from '@/components/product/product-rail-detail'
import type { GalleryAsset } from '@/components/product/gallery-piece'
import { useCart } from '@/lib/cart'
import { trackAddToCart } from '@/lib/meta/client'
import type { Product } from '@/lib/types'

/* ============================================================
   قسم المنتج في عالم الرف
   ------------------------------------------------------------
   • الصفحة server component، فالدالة addToCartSlot لازم تتبني
     هنا جوه ملف client.
   • منطق السلة والتتبّع مستخدَم زي ما هو من المشروع:
     useCart() و trackAddToCart() و AddToCartButton.
     مفيش أي تعديل في منطقهم.
   ============================================================ */

export function RailProductSection({
  product,
  assetsByColour,
  eyebrow,
}: {
  product: Product
  assetsByColour: Record<string, GalleryAsset>
  eyebrow?: string
}) {
  const { addItem, openCart } = useCart()

  const handleAdd = (selection: ProductRailSelection): boolean => {
    /* غير متوفر → ما يضافش */
    if (selection.product.inStock === false) return false

    /* مقاس ناقص → الزرار يرجّع false ويفضل مكانه */
    if (selection.needsSize) return false

    trackAddToCart(selection.product, 1, selection.selectedVariants)
    addItem(selection.product, selection.selectedVariants, 1, false)

    return true
  }

  return (
    <ProductRailDetail
      product={product}
      assetsByColour={assetsByColour}
      eyebrow={eyebrow}
      addToCartSlot={(selection) => (
        <AddToCartButton
          onAction={() => handleAdd(selection)}
          onDone={openCart}
          disabled={selection.product.inStock === false}
          label={
            selection.product.inStock === false
              ? 'غير متوفر'
              : 'أضف إلى السلة'
          }
          labelDone="اتضاف للسلة"
          resetAfter={2400}
          className="atlas-product-detail__add-button"
        />
      )}
    />
  )
}
