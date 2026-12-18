<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <main
    data-slot="sidebar-inset"
    :class="
      cn(
        'bg-background desktop-shell:peer-data-[variant=inset]:m-2 desktop-shell:peer-data-[variant=inset]:ml-0 desktop-shell:peer-data-[variant=inset]:rounded-xl desktop-shell:peer-data-[variant=inset]:shadow-sm desktop-shell:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2 relative flex w-full flex-1 flex-col',
        props.class,
      )
    "
  >
    <slot />
  </main>
</template>
