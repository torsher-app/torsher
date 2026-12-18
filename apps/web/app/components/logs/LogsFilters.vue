<script setup lang="ts">
import type { LogsLevelFilter } from '~/lib/logs'
import { PauseIcon, PlayIcon, SearchIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import FilterBar from '~/components/shell/FilterBar.vue'
import {
  isLogSource,
  LEVEL_FILTERS,
  LOG_SOURCES,
  logSourceLabels,
} from '~/lib/logs'

const { t } = useI18n()
const { levelFilter, source, search, counts, isPaused, setPaused } = useLogs()

// В Select нет пустого значения: «Все источники» — отдельный пункт
const ALL_SOURCES = 'all'

const sourceValue = computed({
  get: () => source.value ?? ALL_SOURCES,
  set: (value: string) => {
    source.value = isLogSource(value) ? value : null
  },
})

// Повторный клик по выбранному чипу снимает выбор в ToggleGroup: остаёмся на нём
function onLevel(value: unknown) {
  if (typeof value === 'string' && value)
    levelFilter.value = value as LogsLevelFilter
}
</script>

<template>
  <FilterBar :label="t('panel.logs.filters.label')" stack-below="lg">
    <ToggleGroup
      type="single"
      :spacing="1"
      :model-value="levelFilter"
      class="shrink-0"
      @update:model-value="onLevel"
    >
      <ToggleGroupItem
        v-for="item in LEVEL_FILTERS"
        :key="item"
        :value="item"
        class="h-7 gap-1.5 border border-transparent px-2.5 text-[13px] font-normal text-muted-foreground hover:bg-transparent data-[state=on]:border-border data-[state=on]:bg-accent data-[state=on]:text-foreground"
      >
        {{ t(`panel.logs.filters.${item}`) }}
        <span
          v-if="counts[item] !== undefined"
          class="text-muted-foreground/70 tabular-nums"
        >{{ counts[item] }}</span>
      </ToggleGroupItem>
    </ToggleGroup>

    <template #controls>
      <Select v-model="sourceValue">
        <SelectTrigger
          size="sm"
          class="w-28 shrink-0 text-[13px] data-[size=sm]:h-8 min-[380px]:w-36 sm:w-40 sm:data-[size=sm]:h-7"
          :aria-label="t('panel.logs.filters.source')"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem :value="ALL_SOURCES">
            {{ t("panel.logs.filters.allSources") }}
          </SelectItem>
          <SelectItem v-for="item in LOG_SOURCES" :key="item" :value="item">
            {{ t(logSourceLabels[item]) }}
          </SelectItem>
        </SelectContent>
      </Select>

      <div class="relative min-w-0 flex-1 lg:w-56 lg:flex-none">
        <SearchIcon
          class="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground sm:top-1.5"
          aria-hidden="true"
        />
        <Input
          v-model="search"
          type="search"
          autocomplete="off"
          class="h-8 pl-8 text-base sm:h-7 sm:text-[13px] md:text-[13px]"
          :placeholder="t('panel.logs.filters.searchPlaceholder')"
          :aria-label="t('panel.logs.filters.search')"
        />
      </div>
      <Button
        variant="ghost"
        size="sm"
        class="h-8 shrink-0 sm:h-7 md:w-32 md:justify-start"
        :aria-label="
          t(
            isPaused
              ? 'panel.logs.filters.resumeLabel'
              : 'panel.logs.filters.pauseLabel',
          )
        "
        :aria-pressed="isPaused"
        @click="setPaused(!isPaused)"
      >
        <component :is="isPaused ? PlayIcon : PauseIcon" aria-hidden="true" />
        <span class="hidden md:inline">{{
          t(isPaused ? "panel.logs.filters.resume" : "panel.logs.filters.pause")
        }}</span>
      </Button>
    </template>
  </FilterBar>
</template>
