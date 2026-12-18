<script setup lang="ts">
import { encode } from 'uqr'

const props = defineProps<{
  value: string
  label: string
}>()

const qr = computed(() => {
  if (!props.value)
    return null
  try {
    return encode(props.value, { ecc: 'M', border: 2 })
  }
  catch {
    return null
  }
})
const viewBox = computed(() =>
  qr.value ? `0 0 ${qr.value.size} ${qr.value.size}` : '',
)

const path = computed(() => {
  if (!qr.value)
    return ''
  const parts: string[] = []
  const { data, size } = qr.value

  for (let y = 0; y < size; y++) {
    const row = data[y]
    if (!row)
      continue
    for (let x = 0; x < size; x++) {
      if (row[x])
        parts.push(`M${x} ${y}h1v1h-1z`)
    }
  }

  return parts.join('')
})
</script>

<template>
  <svg
    v-if="qr"
    class="block rounded-lg border bg-white p-1.5"
    :viewBox="viewBox"
    role="img"
    :aria-label="label"
    shape-rendering="crispEdges"
  >
    <rect width="100%" height="100%" fill="#ffffff" />
    <path :d="path" fill="#111111" />
  </svg>
</template>
