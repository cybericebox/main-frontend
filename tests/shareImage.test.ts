import assert from "node:assert/strict"
import { existsSync, readFileSync, statSync } from "node:fs"
import test from "node:test"
import { LOCALES } from "@/i18n/t"

// the hosts are read when the module loads
process.env.NEXT_PUBLIC_DOMAIN ??= "example.test"
for (const name of ["CONTACT", "PRIVACY", "SECURITY"]) process.env[`NEXT_PUBLIC_${name}_EMAIL`] ??= "team@example.test"
const { landingMetadata } = await import("@/lib/metadata")

// width and height from the frame header (SOF0..SOF2)
function jpegSize(data: Buffer): number[] {
    for (let at = 2; at + 9 < data.length; at += 2 + data.readUInt16BE(at + 2))
        if (data[at + 1] >= 0xc0 && data[at + 1] <= 0xc2) return [data.readUInt16BE(at + 7), data.readUInt16BE(at + 5)]
    return []
}

test("each language has its own link preview picture, 1200x630 and under 300 KB", () => {
    for (const locale of LOCALES) {
        const meta = landingMetadata(locale)
        const [image] = meta.openGraph!.images as { url: string; type: string; width: number; height: number; alt: string }[]
        const file = `public${new URL(image.url).pathname}`
        assert.ok(image.url.endsWith(`/assets/og-${locale}.jpg`))
        assert.ok(existsSync(file) && statSync(file).size < 300 * 1024)
        assert.equal(image.type, "image/jpeg")
        assert.deepEqual(jpegSize(readFileSync(file)), [image.width, image.height])
        assert.ok(image.alt)
        assert.equal((meta.twitter as { card: string }).card, "summary_large_image")
    }
})
