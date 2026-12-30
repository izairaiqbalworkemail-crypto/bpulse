import { products, productPath, releaseLabel } from "@/content/products";
import { ProductReel } from "./ProductReel";
import s from "./reel.module.css";

const films = products.map(({ slug, name, spotlight, release }) => ({
  slug,
  name,
  href: productPath(slug),
  job: spotlight.caption,
  steps: spotlight.stepLabels,
  summary: spotlight.summary,
  release: releaseLabel[release],
}));

export function Products() {
  return (
    <section id="products" className={s.portfolio} aria-labelledby="l7-products">
      <h2 id="l7-products">Products built by bpulse.</h2>
      <ProductReel films={films} />
    </section>
  );
}
