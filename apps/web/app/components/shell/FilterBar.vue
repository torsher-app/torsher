<script setup lang="ts">
import { cn } from '@/lib/utils'

const props = withDefaults(
  defineProps<{
    label: string
    stackBelow?: 'sm' | 'md' | 'lg'
  }>(),
  {
    stackBelow: 'sm',
  },
)

const rowBreakClass = {
  sm: 'sm:min-h-11 sm:flex-row sm:items-center sm:gap-1 sm:pr-2.5 sm:pl-3',
  md: 'md:min-h-11 md:flex-row md:items-center md:gap-1 md:pr-2.5 md:pl-3',
  lg: 'lg:min-h-11 lg:flex-row lg:items-center lg:gap-1 lg:pr-2.5 lg:pl-3',
}

const controlsBreakClass = {
  sm: 'sm:ml-auto sm:shrink-0',
  md: 'md:ml-auto md:shrink-0',
  lg: 'lg:ml-auto lg:shrink-0',
}
</script>

<template>
  <div
    :class="
      cn(
        'flex shrink-0 flex-col gap-1.5 border-b px-3 py-1.5',
        rowBreakClass[props.stackBelow],
      )
    "
    role="toolbar"
    :aria-label="label"
  >
    <div class="no-scrollbar flex min-w-0 items-center overflow-x-auto">
      <slot />
    </div>
    <div
      v-if="$slots.controls"
      :class="
        cn(
          'flex min-w-0 items-center gap-1.5',
          controlsBreakClass[props.stackBelow],
        )
      "
    >
      <slot name="controls" />
    </div>
  </div>
</template>
