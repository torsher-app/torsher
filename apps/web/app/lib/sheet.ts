/**
 * Классы для правой карточки (`SheetContent` со `side="right"`): на телефоне и
 * в низком landscape — на всю ширину и высоту, на `desktop-shell` — плавающая
 * панель 440 px внутри рамки.
 */
export const detailSheetClass = [
  'gap-0 bg-background p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[440px]',
  'desktop-shell:data-[side=right]:inset-y-2 desktop-shell:data-[side=right]:right-2 desktop-shell:data-[side=right]:h-auto desktop-shell:rounded-r-xl desktop-shell:border',
].join(' ')

/**
 * Карточка справа от списка (`Sheet` с `:modal="false"`): клик по содержимому
 * списка — строке, заголовку группы — её не закрывает, строка переключает
 * карточку. Пустое место под строками — сам прокручиваемый контейнер списка:
 * клик туда закрывает карточку, как клик мимо списка
 */
export function keepOpenOnListClick(event: Event, list: string) {
  const target = event.target as HTMLElement | null
  const container = target?.closest(list)

  if (container && container !== target)
    event.preventDefault()
}
