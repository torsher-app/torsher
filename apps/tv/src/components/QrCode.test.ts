import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import QrCode from './QrCode.vue'

async function renderQr(value: string, label = 'QR') {
  const app = createSSRApp(QrCode, { value, label })
  return renderToString(app)
}

describe('tv QrCode', () => {
  it('renders an SVG QR code with role, label and non-empty path', async () => {
    const html = await renderQr(
      'http://192.168.1.10:8080/panel/people?pair=ABC123',
      'Pair QR',
    )
    expect(html).toContain('<svg')
    expect(html).toContain('role="img"')
    expect(html).toContain('aria-label="Pair QR"')
    expect(html).toMatch(/viewbox="0 0 \d+ \d+"/i)
    expect(html).toMatch(/<path d="M\d+ \d+h1v1h-1z/)
  })

  it('omits the SVG without throwing when value is empty or exceeds QR capacity', async () => {
    expect(await renderQr('')).not.toContain('<svg')
    expect(await renderQr('x'.repeat(4000))).not.toContain('<svg')
  })
})
