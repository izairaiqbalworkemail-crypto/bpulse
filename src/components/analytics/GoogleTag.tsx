import Script from "next/script";

/**
 * Google tag, loaded only on the post-conversion confirmation page.
 *
 * It is a conversion tag, not site-wide analytics: no third-party request is
 * made until a visitor reaches /thank-you. The owner sets the Ads conversion
 * id (`AW-...`) and the conversion label; when either is absent this renders
 * nothing, so no fake or unattributed conversion is ever sent.
 */
const tagId = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID;

export function GoogleTag() {
  if (!tagId) return null;

  const init = [
    "window.dataLayer=window.dataLayer||[];",
    "window.gtag=function(){window.dataLayer.push(arguments)};",
    "window.gtag('js',new Date());",
    `window.gtag('config',${JSON.stringify(tagId)});`,
  ].join("");

  return (
    <>
      <Script
        id="google-tag-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: init }}
      />
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`}
        strategy="afterInteractive"
      />
    </>
  );
}