<script setup lang="ts">
import type {
  LibraryNotifyBinding,
  LibraryNotifyCheck,
  LibraryNotifyView,
} from '@torsher/api-client'
import { PlusIcon, Trash2Icon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const props = defineProps<{
  roots: LibraryNotifyView['roots']
  libraries: LibraryNotifyCheck['libraries']
  disabled: boolean
}>()
const bindings = defineModel<LibraryNotifyBinding[]>({ required: true })
const { t } = useI18n()
const id = useId()
const copy = 'panel.settings.storage.mediaServers.'
const branches = ['movies', 'shows'] as const
const choices = computed(() =>
  props.roots.flatMap(root =>
    branches.map(branch => ({
      folderId: root.id,
      localRoot: root.path,
      branch,
    })),
  ),
)
function matchingLibraries(branch: LibraryNotifyBinding['branch']) {
  return props.libraries.filter(library => library.branches.includes(branch))
}
function bindingKey(
  binding: Pick<LibraryNotifyBinding, 'folderId' | 'branch'>,
) {
  return JSON.stringify([binding.folderId, binding.branch])
}

const spare = computed(() =>
  choices.value.find(
    choice =>
      !bindings.value.some(
        binding => bindingKey(binding) === bindingKey(choice),
      ),
  ),
)
function libraryOf(binding: LibraryNotifyBinding) {
  return matchingLibraries(binding.branch).find(
    library => library.id === binding.libraryId,
  )
}

function addBinding() {
  if (spare.value) {
    bindings.value.push({
      ...spare.value,
      libraryId: '',
      location: '',
      remoteRoot: '',
    })
  }
}

function updateLocal(binding: LibraryNotifyBinding, key: unknown) {
  const choice = choices.value.find(item => bindingKey(item) === key)
  if (choice) {
    Object.assign(binding, choice, {
      libraryId: '',
      location: '',
      remoteRoot: '',
    })
  }
}

function updateLibrary(binding: LibraryNotifyBinding, id: unknown) {
  binding.libraryId = typeof id === 'string' ? id : ''
  const locations = libraryOf(binding)?.locations ?? []
  updateLocation(binding, locations.length === 1 ? locations[0] : undefined)
}

function updateLocation(binding: LibraryNotifyBinding, location: unknown) {
  binding.location = typeof location === 'string' ? location : ''
  binding.remoteRoot = binding.location
}
</script>

<template>
  <div class="grid gap-3">
    <div
      v-for="(binding, index) in bindings"
      :key="bindingKey(binding)"
      class="grid min-w-0 gap-3 rounded-lg border p-3"
    >
      <div class="flex items-end gap-2">
        <div class="grid min-w-0 flex-1 gap-2">
          <Label :for="`${id}-local-${index}`">{{
            t(`${copy}localFolder`)
          }}</Label>
          <Select
            :model-value="bindingKey(binding)"
            :disabled="disabled"
            @update:model-value="updateLocal(binding, $event)"
          >
            <SelectTrigger
              :id="`${id}-local-${index}`"
              class="w-full min-w-0 font-mono"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent class="max-w-[var(--reka-select-trigger-width)]">
              <SelectItem
                v-for="choice in choices"
                :key="bindingKey(choice)"
                :value="bindingKey(choice)"
                :disabled="
                  bindings.some(
                    (row) =>
                      row !== binding && bindingKey(row) === bindingKey(choice),
                  )
                "
                class="font-mono"
              >
                {{ choice.localRoot.replace(/\/$/, "") }}/{{ choice.branch }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          :disabled="disabled"
          :aria-label="t('panel.common.delete')"
          @click="bindings.splice(index, 1)"
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <div class="grid min-w-0 gap-2">
          <Label :for="`${id}-library-${index}`">{{
            t(`${copy}library`)
          }}</Label>
          <Select
            :model-value="binding.libraryId"
            :disabled="disabled"
            @update:model-value="updateLibrary(binding, $event)"
          >
            <SelectTrigger
              :id="`${id}-library-${index}`"
              class="w-full min-w-0"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent class="max-w-[var(--reka-select-trigger-width)]">
              <SelectItem
                v-for="library in matchingLibraries(binding.branch)"
                :key="library.id"
                :value="library.id"
              >
                {{ library.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="grid min-w-0 gap-2">
          <Label :for="`${id}-location-${index}`">{{
            t(`${copy}location`)
          }}</Label>
          <Select
            :model-value="binding.location"
            :disabled="disabled || !libraryOf(binding)"
            @update:model-value="updateLocation(binding, $event)"
          >
            <SelectTrigger
              :id="`${id}-location-${index}`"
              class="w-full min-w-0 font-mono"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent class="max-w-[var(--reka-select-trigger-width)]">
              <SelectItem
                v-for="location in libraryOf(binding)?.locations"
                :key="location"
                :value="location"
                class="font-mono"
              >
                {{ location }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="grid min-w-0 gap-2">
        <Label :for="`${id}-remote-${index}`">{{
          t(`${copy}remoteFolder`)
        }}</Label>
        <Input
          :id="`${id}-remote-${index}`"
          v-model="binding.remoteRoot"
          class="font-mono"
          :disabled="disabled || !binding.location"
          :aria-describedby="`${id}-hint-${index}`"
          maxlength="4096"
          spellcheck="false"
          autocomplete="off"
        />
        <p :id="`${id}-hint-${index}`" class="text-xs text-muted-foreground">
          {{ t(`${copy}pathHelp`) }}
        </p>
      </div>
    </div>

    <Button
      v-if="spare && bindings.length < 64"
      type="button"
      variant="outline"
      size="sm"
      class="justify-self-start"
      :disabled="disabled"
      @click="addBinding"
    >
      <PlusIcon aria-hidden="true" />
      {{ t(`${copy}addFolder`) }}
    </Button>
  </div>
</template>
