import Link from "next/link";
import { ProductMark } from "@/components/pulse/products/identity";
import { productPath, products, releaseLabel } from "@/content/products";
import { Seen } from "./Seen";
import s from "./landing.module.css";

export function Products() {
  return (
    <section className={`${s.band} ${s.white}`} aria-labelledby="l7-products">
      <div className={s.wrap}>
        <Seen as="header" className={`${s.head} ${s.headRow}`}>
          <h2 id="l7-products">Products we build for ourselves.</h2>
          <Link href="/products" className={s.more}>
            <span>See the portfolio</span>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 10h12M11 5l5 5-5 5" />
            </svg>
          </Link>
        </Seen>
        <Seen>
          <ul className={s.products}>
            {products.map((product) => (
              <li key={product.slug}>
                <Link href={productPath(product.slug)} className={s.productCard} data-tone={product.slug}>
                  <span className={s.productShot}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={product.views[0].src} alt="" width={1440} height={900} />
                  </span>
                  <span className={s.productMeta}>
                    <ProductMark slug={product.slug} />
                    <b>{product.name}</b>
                    <span>{releaseLabel[product.release]}</span>
                  </span>
                  <span className={s.productLine}>{product.line}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Seen>
      </div>
    </section>
  );
}
