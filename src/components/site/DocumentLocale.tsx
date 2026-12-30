"use client"

// The head of the document after a switch of language in place. Each address is prerendered with its own language and
// metadata; here the same values are written again for the address shown.
import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { landingMetadata, legalMetadata } from "@/lib/metadata"
import { resolveRoute } from "@/lib/routes"

export function DocumentLocale() {
    const { locale } = useI18n()
    const pathname = usePathname() || "/"
    useEffect(() => {
        const route = resolveRoute(pathname.split("/").filter(Boolean))
        if (!route) return
        const meta = route.page === "home" ? landingMetadata(route.locale) : legalMetadata(route.page, route.locale)
        const og = meta.openGraph as { title: string; description: string; locale: string; url: string; siteName: string }
        const title = (meta.title as { absolute: string }).absolute
        document.documentElement.lang = locale
        document.title = title
        const set = (selector: string, attribute: string, value: string) => document.head.querySelector(selector)?.setAttribute(attribute, value)
        set('meta[name="description"]', "content", meta.description!)
        set('link[rel="canonical"]', "href", String(meta.alternates!.canonical))
        set('meta[property="og:title"]', "content", og.title)
        set('meta[property="og:description"]', "content", og.description)
        set('meta[property="og:url"]', "content", og.url)
        set('meta[property="og:locale"]', "content", og.locale)
        set('meta[property="og:site_name"]', "content", og.siteName)
        set('meta[name="twitter:title"]', "content", og.title)
        set('meta[name="twitter:description"]', "content", og.description)
        const [image] = (meta.openGraph as { images: { url: string; alt: string }[] }).images
        set('meta[property="og:image"]', "content", image.url)
        set('meta[property="og:image:alt"]', "content", image.alt)
        set('meta[name="twitter:image"]', "content", image.url)
        set('meta[name="twitter:image:alt"]', "content", image.alt)
        // the only other language of the site is now the alternate
        set('meta[property="og:locale:alternate"]', "content", ((meta.openGraph as { alternateLocale?: string[] }).alternateLocale ?? [])[0] ?? "")
    }, [locale, pathname])
    return null
}
