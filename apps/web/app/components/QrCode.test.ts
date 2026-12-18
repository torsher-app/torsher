import type { Component } from 'vue'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import * as vue from 'vue'
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc'

interface TestNode {
  tag: string
  props: Record<string, unknown>
  children: TestNode[]
}

function loadQrComponent() {
  const source = readFileSync(
    new URL('./QrCode.vue', import.meta.url),
    'utf8',
  ).replace(
    '<script setup lang="ts">',
    '<script setup lang="ts">\nimport { computed } from "vue"',
  )
  const { descriptor } = parse(source)
  const compiled = compileScript(descriptor, { id: 'web-qr-code' })
  const tpl = compileTemplate({
    id: 'web-qr-code',
    filename: 'QrCode.vue',
    source: descriptor.template!.content,
    compilerOptions: { bindingMetadata: compiled.bindings },
  })
  const code = ts.transpileModule(
    `${compiled.content}\n${tpl.code.replace('export function render', 'function render')}`,
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText
  const exports: { default?: Component } = {}
  const require = createRequire(import.meta.url)
  const load = (id: string) => (id === 'vue' ? vue : require(id))
  // Compile local SFC setup & template; no remote code is involved.
  // eslint-disable-next-line no-new-func
  new Function(
    'require',
    'exports',
    `${code}\nexports.default.render = render`,
  )(load, exports)
  return exports.default!
}

const QrCode = loadQrComponent()

function renderQr(value: string, label = 'Invite QR') {
  const root: TestNode = { tag: 'root', props: {}, children: [] }
  const renderer = vue.createRenderer<TestNode, TestNode>({
    patchProp(el, key, _prev, next) {
      el.props[key] = next
    },
    insert(child, parent) {
      parent.children.push(child)
    },
    remove(child) {
      const idx = root.children.indexOf(child)
      if (idx >= 0)
        root.children.splice(idx, 1)
    },
    createElement(tag) {
      return { tag, props: {}, children: [] }
    },
    createText(text) {
      return { tag: '#text', props: { text }, children: [] }
    },
    createComment() {
      return { tag: '#comment', props: {}, children: [] }
    },
    setText() {},
    setElementText() {},
    parentNode: () => null,
    nextSibling: () => null,
  })
  const app = renderer.createApp(QrCode, { value, label })
  app.mount(root)
  const svg = root.children.find(node => node.tag === 'svg')
  app.unmount()
  return svg
}

describe('web QrCode', () => {
  it('renders an SVG QR code for valid input', () => {
    const svg = renderQr(
      'https://torsher.example/#/invite?token=abc',
      'Invite QR',
    )
    expect(svg).toBeDefined()
    expect(svg?.props.role).toBe('img')
    expect(svg?.props['aria-label']).toBe('Invite QR')
    const path = svg?.children.find(node => node.tag === 'path')
    expect(String(path?.props.d ?? '').length).toBeGreaterThan(0)
  })

  it('omits SVG gracefully when value is empty or exceeds QR capacity', () => {
    expect(renderQr('')).toBeUndefined()
    expect(renderQr('x'.repeat(4000))).toBeUndefined()
  })
})
