import type React from "react"
import type { Viewport } from "next"
import "@/app/globals.css"
import "@/styles/site.css"
// The error boundary (app/error.tsx → ErrorPage) is a segment of every route: left to itself, its stylesheet is only
// preloaded and the browser reports it as «preloaded but not used». Loaded here it is an ordinary stylesheet.
import "@/styles/ds/components/error-page.css"
import "@/styles/ds/components/link.css"
import "@/styles/wordmark.css"
import "@/components/feedback-link.css"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { ApiProvider } from "@/components/ApiProvider"
import { Analytics } from "@/components/site/Analytics"
import { TooltipClamp } from "@/components/ib/TooltipClamp"
import { OverflowTipLayer } from "@/components/ib/OverflowTipLayer"
import { ChunkRecovery } from "@/components/ChunkRecovery"
import { CHUNK_RECOVERY_BOOT_SCRIPT } from "@/lib/chunkRecovery"
import { LANGUAGE_BOOT_SCRIPT, LANGUAGE_PENDING_SCRIPT, redirectsByChoice } from "@/lib/language"
import { THEME_BOOT_SCRIPT } from "@/lib/theme"
import { SIGNED_HINT_BOOT_SCRIPT } from "@/lib/signedHint"
import { SignedOutNotice } from "@/components/site/SignedOutNotice"
import { SkipLink } from "@/components/site/SkipLink"
import { DocumentLocale } from "@/components/site/DocumentLocale"
import { API_ENABLED } from "@/lib/links"
import { I18nProvider } from "@/i18n/I18nProvider"
import type { Locale } from "@/i18n/t"

// Browser chrome follows the navbar surface (--ib-surface per theme).
export const VIEWPORT: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
        { media: "(prefers-color-scheme: dark)", color: "#413F4E" },
    ],
}

// The HTML shell shared by both root layouts (app/(site): the default language; app/[lang]: the other one): theme boot,
// API probe (optional: the landing renders without the API). Navbar/Footer come from the layouts below the root.
export function RootShell({ locale, followPath = false, followLater = false, children }: Readonly<{ locale: Locale; followPath?: boolean; followLater?: boolean; children: React.ReactNode }>) {
    return (
        // data-theme is set by the boot script before hydration — hence suppressHydrationWarning.
        <html lang={locale} className={`${GeistSans.variable} ${GeistMono.variable}`} data-scroll-behavior="smooth" data-api-enabled={API_ENABLED} suppressHydrationWarning>
            <head>
                {/* static constant, first: another language was chosen, so nothing of this page needs to run */}
                {/* eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml */}
                {redirectsByChoice(locale) && <script dangerouslySetInnerHTML={{ __html: LANGUAGE_BOOT_SCRIPT }} />}
                {/* static constant: no text of the default language flashes on the 404 of a prefixed address */}
                {/* eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml */}
                {followLater && <script dangerouslySetInnerHTML={{ __html: LANGUAGE_PENDING_SCRIPT }} />}
                {/* eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml */}
                <script dangerouslySetInnerHTML={{ __html: CHUNK_RECOVERY_BOOT_SCRIPT }} />
                {/* static constant, no user input — runs before paint to avoid a light flash */}
                {/* eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml */}
                <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
                {/* static constant: picks the avatar placeholder or "Sign in" in the navbar before first paint */}
                {/* eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml */}
                <script dangerouslySetInnerHTML={{ __html: SIGNED_HINT_BOOT_SCRIPT }} />
            </head>
            {/* Browser extensions can add attributes to body before React hydrates. */}
            <body suppressHydrationWarning>
                <ChunkRecovery />
                <I18nProvider locale={locale} followPath={followPath} followLater={followLater}>
                    <SkipLink />
                    {followPath && <DocumentLocale />}
                    <ApiProvider>{children}</ApiProvider>
                    <SignedOutNotice />
                    {/* the consent panel is always mounted ("Cookie settings"); GA loads only when configured */}
                    <Analytics gaId={process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID} />
                </I18nProvider>
                {/* keeps ds tooltips inside the viewport on narrow screens */}
                <TooltipClamp />
                <OverflowTipLayer />
            </body>
        </html>
    );
}
