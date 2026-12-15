import React, { useState } from 'react';
import { Gamepad2, KeyRound, ShoppingBag } from 'lucide-react';
import { motion } from 'motion/react';
import { PublicProduct } from '../types';

interface ProductCardProps {
  product: PublicProduct;
  onSelect: (product: PublicProduct) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const isOutOfStock = product.product_type === 'STOCK_ACCOUNT' && product.available_stock <= 0;

  const categoryLabel =
    product.product_type === 'API_TOPUP'
      ? product.category === 'GIFTCARD'
        ? 'گیفت‌کارت آنی'
        : 'شارژ مستقیم API'
      : 'اکانت آماده انبار';

  const stockLabel =
    product.product_type === 'API_TOPUP'
      ? 'تحویل آنی خودکار'
      : isOutOfStock
        ? 'ناموجود در انبار'
        : `موجودی انبار: ${product.available_stock.toLocaleString('fa-IR')} عدد`;

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_10px_30px_-14px_rgba(15,23,42,0.10)] hover:shadow-[0_20px_40px_-15px_rgba(37,99,235,0.18)] hover:border-blue-300/80 transition-shadow duration-200"
    >
      <div>
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
          {!imgFailed && product.image_url ? (
            <img
              src={product.image_url}
              alt={product.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-blue-50 via-white to-orange-50 p-6 text-slate-600">
              {product.product_type === 'API_TOPUP' ? (
                <KeyRound className="h-10 w-10 text-blue-600" />
              ) : (
                <Gamepad2 className="h-10 w-10 text-emerald-600" />
              )}
              <span className="text-xs font-semibold text-slate-700">{product.game_name}</span>
            </div>
          )}
        </div>

        <div className="p-5">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="text-blue-600 font-semibold">{product.game_name}</span>
            <span aria-hidden="true">·</span>
            <span>{categoryLabel}</span>
          </div>

          <h3 className="text-base font-bold leading-snug text-slate-900">{product.title}</h3>

          <p className="mt-2 text-xs font-semibold text-[#E84A27]">{product.level_info}</p>

          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
            {product.description}
          </p>
        </div>
      </div>

      <div className="border-t border-slate-100 px-5 py-4 flex items-center justify-between gap-4 bg-slate-50/75">
        <div className="flex flex-col">
          <span className="text-base font-extrabold text-slate-900 tabular-nums">
            {product.price_toman.toLocaleString('fa-IR')}{' '}
            <span className="text-xs font-medium text-slate-500">تومان</span>
          </span>
          <span
            className={`mt-0.5 text-xs font-medium ${
              isOutOfStock ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {stockLabel}
          </span>
        </div>

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={() => onSelect(product)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            isOutOfStock
              ? 'cursor-not-allowed bg-slate-200 text-slate-400'
              : 'bg-gradient-to-l from-[#FF5A36] to-[#FF7849] text-white shadow-[0_6px_16px_-4px_rgba(255,90,54,0.45)] hover:brightness-105 active:scale-[0.98] cursor-pointer'
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          <span>{isOutOfStock ? 'ناموجود' : 'سفارش و خرید آنی'}</span>
        </button>
      </div>
    </motion.article>
  );
};
