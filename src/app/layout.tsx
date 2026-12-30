import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/providers/Providers";
import { SITE_URL } from "@/lib/site-config";
import { translations } from "@/lib/translations";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

const { title, description } = translations.en.meta;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Eutopia Stack",
    title,
    description,
    url: "/",
    locale: "en_IE",
    alternateLocale: ["pl_PL", "fr_FR", "de_DE"],
  },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#09090b" };

const organization = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Eutopia Stack",
  description,
  url: SITE_URL,
  address: { "@type": "PostalAddress", addressLocality: "Warsaw", addressCountry: "PL" },
  areaServed: ["PL", "EU"],
  availableLanguage: ["en", "pl", "fr", "de"],
};

/**
 * Runs before first paint. Theme: saved choice, dark otherwise.
 * Lite: the page is sent in its plain version, for browsers without scripts. Weak devices, data saving, reduced motion and browsers without WebGL keep it.
 * Gate: first-time visitors start at the entry gate, unless they follow a link to a section or prefer
 * reduced motion. They can still start the tour from the navbar.
 * Language: ?lang= in the address, then the saved choice, then the browser language.
 */
const bootScript = `(function(){var d=document.documentElement,s=null,l=null;
try{s=localStorage.getItem("theme");l=localStorage.getItem("lang")}catch(e){}
if(s!=="light"&&s!=="dark")s="dark";
d.dataset.theme=s;delete d.dataset.lite;
var ok=["en","pl","fr","de"],q=new URLSearchParams(location.search).get("lang");
l=[q,l].concat((navigator.languages||[]).map(function(x){return x.slice(0,2).toLowerCase()})).find(function(x){return ok.indexOf(x)>-1})||"en";
var n=navigator,c=n.connection||{},g=0;try{var v=document.createElement("canvas").getContext("webgl2");g=!!v;v&&v.getExtension("WEBGL_lose_context").loseContext()}catch(e){}
if(!g||c.saveData||n.deviceMemory<3||n.hardwareConcurrency<3||matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.lite="";
try{if(!localStorage.getItem("eutopia_tour_seen")&&location.hash.length<2&&!matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.gate=""}catch(e){}
window.__boot={theme:s,lang:l};d.lang=l;if(l!=="en")d.dataset.boot="";})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" data-lite="" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <noscript>
          <style>{`.reveal{transform:none!important;opacity:1!important}.scene-3d{display:none!important}`}</style>
        </noscript>
      </head>
      <body className="font-sans">
        <Providers>{children}</Providers>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
      </body>
    </html>
  );
}
