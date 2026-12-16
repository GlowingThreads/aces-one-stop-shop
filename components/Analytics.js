import Script from "next/script";
import site from "../site.config";

// Visitor statistics, only when an account is set in site.config.js analytics. Loaded after the page is
// interactive so it never slows the first view.
export default function Analytics() {
  const { googleId = "", plausible = "" } = site.analytics || {};
  const ga = /^G-[A-Z0-9]+$/i.test(googleId) ? googleId : "";
  return (
    <>
      {plausible && (
        <Script src="https://plausible.io/js/script.js" data-domain={plausible} strategy="afterInteractive" />
      )}
      {ga && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga-setup" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config",${JSON.stringify(ga)});`}
          </Script>
        </>
      )}
    </>
  );
}
