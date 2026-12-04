<script setup lang="ts">
import type { Card } from '@torsher/api-client'
import { openTitleActions } from '../titleActions.ts'
import DownloadBadge from './DownloadBadge.vue'
import FollowBadge from './FollowBadge.vue'
import PosterRatingBadge from './PosterRatingBadge.vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCachedPoster } from '../composables/useCachedPoster.ts'
import { useImageError } from '../composables/useImageError.ts'
import WatchedMark from './WatchedMark.vue'

const props = withDefaults(
  defineProps<{
    card: Card
    // В рядах карточка без текста, в сетке поиска — с названием и годом
    caption?: boolean
    // Далёкие от фокуса ряды не держат картинки в памяти ТВ
    loadImage?: boolean
    cachedImageOnly?: boolean
    badges?: boolean
    // Профиль смотрел этот тайтл
    watched?: boolean
    // Карточка того тайтла, на чьей странице ряд: части франшизы
    current?: boolean
    // Долгое нажатие открывает меню действий; при выборе тайтла для раздачи — нет
    actions?: boolean
    customMenu?: boolean
  }>(),
  {
    caption: false,
    loadImage: true,
    badges: true,
    watched: false,
    current: false,
    actions: true,
  },
)

const emit = defineEmits<{ select: [event: MouseEvent], menu: [] }>()

function openActions() {
  if (props.customMenu) {
    emit('menu')
    return
  }
  if (!props.actions)
    return
  openTitleActions({
    id: props.card.id,
    title: props.card.title,
    kind: props.card.kind,
  })
}

const { t } = useI18n()

const cached = useCachedPoster(() =>
  props.cachedImageOnly && props.loadImage ? props.card.poster : undefined,
)
const poster = computed(() =>
  props.cachedImageOnly ? cached.value : props.card.poster,
)
const broken = useImageError(() => poster.value)

// Подпись в сетке поиска: «2024 · фильм»
const meta = computed(() => {
  const kind = t(
    props.card.kind === 'movie' ? 'search.movie' : 'search.series',
  )

  return props.card.year ? `${props.card.year} · ${kind}` : kind
})
</script>

<template>
  <button
    v-focusable
    class="card poster-card"
    type="button"
    :data-long-press="actions || customMenu ? '' : undefined"
    :aria-current="current ? 'true' : undefined"
    :aria-label="`${card.title} · ${meta}`"
    @click="$emit('select', $event)"
    @longpress="openActions"
  >
    <span class="poster-card__frame">
      <img
        v-if="poster && loadImage && !broken"
        class="poster-card__image"
        :src="poster"
        alt=""
        decoding="async"
        @error="broken = true"
      >
      <span v-else-if="!poster || broken" class="poster-card__placeholder">
        {{ card.title }}
      </span>
      <span v-if="current" class="poster-card__current" />
      <PosterRatingBadge v-if="badges" :card="card" />
      <DownloadBadge v-if="badges" :card="card" />
      <WatchedMark v-if="badges && watched" class="poster-card__watched" />
      <FollowBadge v-if="badges" :card="card" :shifted="watched" />
      <span class="card__ring" />
    </span>
    <template v-if="caption">
      <span class="poster-card__title">{{ card.title }}</span>
      <span class="poster-card__year">{{ meta }}</span>
    </template>
  </button>
</template>

<style scoped>
.poster-card {
  position: relative;
  display: block;
  flex-shrink: 0;
  width: var(--poster-width);
  padding: 0;
  border: 0;
  border-radius: var(--radius-m);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}

/* aspect-ratio появился в Chromium 88 — пропорции 2:3 держим через padding */
.poster-card__frame {
  position: relative;
  display: block;
  padding-top: 150%;
  border-radius: var(--radius-m);
  background: var(--color-surface-raised);
}

.poster-card__image,
.poster-card__placeholder {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: var(--radius-m);
}

.poster-card__image {
  object-fit: cover;
}

/* Рамка акцентом внутри постера; в фокусе её сменяет кольцо фокуса — двойная обводка читалась как ошибка */
.poster-card__current {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  border: calc(var(--u) * 4) solid var(--color-accent);
  border-radius: var(--radius-m);
  pointer-events: none;
}

.poster-card:focus .poster-card__current {
  opacity: 0;
}

/* Правый верхний угол занимает своя оценка профиля: отметка — слева */
.poster-card__frame .poster-card__watched {
  right: auto;
  left: calc(var(--u) * 12);
}

.poster-card__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-2);
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: var(--font-size-s);
  text-align: center;
}

.poster-card__title,
.poster-card__year {
  display: block;
  min-height: calc(var(--font-size-s) * var(--line-height));
  overflow: hidden;
  font-size: var(--font-size-s);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.poster-card__title {
  margin-top: calc(var(--u) * 14);
  font-weight: 600;
}

.poster-card__year {
  color: var(--color-text-muted);
}
</style>
