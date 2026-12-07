<template>
  <span v-bind="safeAttrs">{{ node?.content ?? '' }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type AttrValue = string | boolean | null
type AttrEntry = [string, AttrValue] | { name: string; value: AttrValue }
type CustomSpanAttrs = AttrEntry[] | Record<string, AttrValue> | null | undefined

interface CustomSpanNode {
  type?: string
  tag?: string
  content?: string
  attrs?: CustomSpanAttrs
  loading?: boolean
  autoClosed?: boolean
}

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  node?: CustomSpanNode
}>()

/** 这些属性可能改变行为或导致脚本执行，不允许誊写到真实 span 上 */
const BLOCKED_ATTRS = new Set([
  'is',
  'srcdoc',
  'src',
  'href',
  'xlink:href',
  'action',
  'formaction',
  'poster',
  'background',
  'innerHTML',
])

function toEntries(attrs: CustomSpanAttrs): [string, AttrValue][] {
  if (!attrs) {
    return []
  }
  if (Array.isArray(attrs)) {
    return attrs
      .filter((item): item is AttrEntry => Boolean(item) && typeof item === 'object')
      .map((item) => Array.isArray(item)
        ? [String(item[0]), item[1] as AttrValue]
        : [String(item.name), item.value as AttrValue])
  }
  return Object.entries(attrs).map(([name, value]) => [name, value as AttrValue])
}

/** 过滤 CSS 中可触发脚本执行的写法（LLM 生成的 style 不可信） */
function sanitizeStyle(value: string): string {
  if (/javascript\s*:|expression\s*\(|@import|behavior\s*:|-moz-binding/i.test(value)) {
    return ''
  }
  return value.trim()
}

/**
 * markstream 解析 <custom-span style="..." class="...">文案</custom-span> 后，
 * 节点属性在 node.attrs 中；此处转成 span 上的真实 DOM 属性。
 */
const safeAttrs = computed<Record<string, string>>(() => {
  const result: Record<string, string> = {}
  for (const [rawName, value] of toEntries(props.node?.attrs)) {
    const name = rawName.trim().toLowerCase()
    if (!name || name.startsWith('on') || BLOCKED_ATTRS.has(name)) {
      continue
    }
    if (value === false || value === null || value === undefined) {
      continue
    }
    const stringValue = value === true ? '' : String(value)
    if (name === 'style') {
      const style = sanitizeStyle(stringValue)
      if (style) {
        result.style = style
      }
      continue
    }
    result[name] = stringValue
  }
  return result
})
</script>
