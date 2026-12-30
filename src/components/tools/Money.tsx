"use client";

import { useAnimatedNumber } from "./useAnimatedNumber";

const format = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** A dollar figure that eases to its new value instead of jumping. */
export function Money({ value }: Readonly<{ value: number }>) {
  const shown = useAnimatedNumber(value);
  return <>{format.format(Math.round(shown))}</>;
}
