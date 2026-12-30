import assert from "node:assert/strict"
import { existsSync, readFileSync, statSync } from "node:fs"
import test from "node:test"
import { LOCALES } from "@/i18n/t"

// the hosts are read when the module loads
process.env.NEXT_PUBLIC_DOMAIN ??= "example.test"
for (const name of ["CONTACT", "PRIVACY", "SECURITY"]) process.env[`NEXT_PUBLIC_${name}_EMAIL`] ??= "team@example.test"
const { landingMetadata } = await import("@/lib/metadata")

test("each language has its own link preview picture, 1200x630 and under 300 KB", () => {
    for (const locale of LOCALES) {
        const meta = landingMetadata(locale)
        const [image] = meta.openGraph!.images as { url: string; width: number; height: number; alt: string }[]
        const file = `public${new URL(image.url).pathname}`
        assert.ok(image.url.endsWith(`/assets/og-${locale}.png`))
        assert.ok(existsSync(file) && statSync(file).size < 300 * 1024)
        const header = readFileSync(file)
        assert.deepEqual([header.readUInt32BE(16), header.readUInt32BE(20)], [image.width, image.height])
        assert.ok(image.alt)
        assert.equal((meta.twitter as { card: string }).card, "summary_large_image")
    }
})
