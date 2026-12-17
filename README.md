# CKC UI

AI 对话回答展示组件库（Vue 3 + TypeScript）。接收流式消息并自动分组展示思考过程、工具调用、正文、文档与推荐问题，Markdown 渲染组件可替换。

## 特性

- 💬 流式消息展示：相同来源（`traceId` + `sessionId` + `type`）的连续消息自动合并
- 🧠 消息分组：思考过程（thinking）自动开启新分组，结束后执行过程可整体折叠
- 🔧 工具调用展示：`tool_use` / `tool_use_silent` 两种样式，`tool_result` 自动标记完成
- 🃏 丰富卡片：日程 / 会议 / 文件 / 知识卡片（经 markstream 自定义节点渲染）
- 📝 Markdown 渲染可替换：默认 markstream-vue，可传入自定义组件
- 🎯 TypeScript 类型完整

## 安装

```bash
pnpm install ckc-ui
```

## 快速开始

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { CkcAnswer } from 'ckc-ui'
import 'ckc-ui/dist/style.css'
import type { Message, Document } from 'ckc-ui'

const messages = ref<Message[]>([])
const ckcAnswerRef = ref<InstanceType<typeof CkcAnswer>>()

// 流式接收消息：直接 push 即可，组件内部自动合并、分组
const onStreamMessage = (message: Message) => {
  messages.value.push(message)
}

const stopChat = () => {
  ckcAnswerRef.value?.stopChat()
}
</script>

<template>
  <CkcAnswer
    ref="ckcAnswerRef"
    :messages="messages"
    @clickRecomendation="(msg: string) => console.log(msg)"
    @clickDocument="(doc: Document) => console.log(doc)"
  >
    <!-- 对话结束后的操作区 -->
    <template #actions="{ messageViewInfo }">
      <button @click="stopChat">停止</button>
    </template>
  </CkcAnswer>
</template>
```

## 自定义 Markdown 渲染组件

默认使用 markstream-vue 的 `MarkdownRender`。如需替换，传入 `markdownComponent`（接收 `content` / `customHtmlTags` / `customId` / `loading` 四个 props）：

```vue
<script setup lang="ts">
import { CkcAnswer } from 'ckc-ui'
import 'ckc-ui/dist/style.css'
import MyMarkdownRenderer from './MyMarkdownRenderer.vue'
</script>

<template>
  <CkcAnswer :messages="messages" :markdown-component="MyMarkdownRenderer" />
</template>
```

## 注册自定义节点（卡片渲染）

日程 / 会议 / 文件 / 知识卡片以及自定义 HTML 片段，是通过 markstream-vue 的自定义节点机制渲染的。使用默认 Markdown 渲染时，需注册以下组件：

```ts
import { setCustomComponents } from 'markstream-vue'
import { CustomData, CustomDataArray, CustomSpan } from 'ckc-ui'

// 可选：卡片按移动端样式展示（默认 'pc'，影响文件卡片下载按钮等）
CustomData.useSource = 'mobile'
CustomDataArray.useSource = 'mobile'

setCustomComponents('docs', {
  'custom-data': CustomData,         // 单个卡片：schedule / meeting / fileinfo
  'custom-data-array': CustomDataArray, // 卡片数组：另支持 wikiinfo / wikilink
  'custom-span': CustomSpan,         // 行内自定义 span（属性经安全过滤）
})
```

卡片数据以 JSON 形式写在消息 `content` 中，例如：

```json
<custom-data-array>[{"type":"fileinfo","filename":"报告.pdf","url":"/files/report.pdf"}]</custom-data-array>
```

## Props

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `messages` | `Message[]` | — | 当前消息列表（流式 push 即可） |
| `historyMessages` | `Message[]` | — | 历史消息 |
| `customHtmlTags` | `string[]` | — | 透传给 Markdown 渲染组件的自定义 HTML 标签 |
| `renderCustomId` | `string` | — | 透传给 Markdown 渲染组件的自定义 ID |
| `useSource` | `string` | `'pc'` | 使用来源，传 `'mobile'` 走移动端样式 |
| `markdownComponent` | `Component` | `MarkdownRender` | 自定义 Markdown 渲染组件 |
| `showFileSave` | `boolean` | `true` | 文件卡片是否展示「保存到个人知识库」（按文件后缀过滤） |
| `showPublishSkill` | `boolean` | `false` | 文件卡片是否展示「发布到技能市场」（仅 `.zip`） |
| `fileDownloadToken` | `string` | — | 文件下载鉴权 token，下载时以 `jwt-token` 请求头携带 |
| `isHistory` | `boolean` | `false` | 是否为历史记录 |

## Message 数据结构

```ts
import { MessageType, type Message, type MessageViewInfo } from 'ckc-ui'

interface Document {
  fileName: string
  ossUrl: string
}

interface Message {
  type: MessageType | undefined
  traceId: string
  sessionId: string
  content: string | Document | string[] | undefined
  endFlag?: boolean      // 结束标志（true 时对话结束）
  command?: string       // 工具调用命令（tool_use 展示用）
  summary?: string       // 摘要，用作消息组标题
  timeConsuming?: string // 耗时（毫秒），end 消息携带
}
```

### 消息类型及行为

| 类型 | 行为 |
|------|------|
| `thinking` | 思考过程，自动开启新分组，可展开 / 折叠 |
| `answer` / `exception` | 正文内容（`exception` 出现即视为对话结束） |
| `tool_use` / `tool_use_silent` | 工具调用过程（`_silent` 为静默样式） |
| `tool_result` / `tool_result_silent` | 不直接展示，用于把对应工具调用标记为已完成 |
| `documents` | 文档消息组 |
| `recommendations` | 推荐问题列表，展示在回答下方 |
| `human_confirm` | 用户确认请求，经 `confirm` 插槽渲染 |
| `task_list` | 任务列表，经 `taskList` 插槽渲染 |
| `analysis` | 任务分析提示文案 |
| `end` | 对话结束（`timeConsuming` 记录总耗时） |

分组规则：`traceId` + `sessionId` + `type` 都相同的连续消息会合并内容；`thinking` 消息开启新分组；对话结束后组件会把执行过程折叠为带标题的分组。

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `clickRecomendation` | `message: string` | 点击推荐问题 |
| `clickDocument` | `document: Document` | 点击文档 |

## 插槽

| 插槽 | 作用域 | 说明 |
|------|--------|------|
| `confirm` | `{ confirmInfo: Message }` | 渲染 `human_confirm` 用户确认消息 |
| `taskList` | `{ taskListInfo: Message }` | 渲染 `task_list` 任务列表 |
| `actions` | `{ messageViewInfo: MessageViewInfo[] }` | 对话结束后的操作区 |

## 方法（ref 调用）

| 方法 | 说明 |
|------|------|
| `stopChat()` | 停止对话：进行中的思考标记为中断（break） |

## 卡片交互事件（cardEmitter）

卡片组件不走 Vue emits，而是通过 `provide('cardEmitter', emitter)` 注入的 [mitt](https://github.com/developit/mitt) 实例广播事件：

```ts
import { provide } from 'vue'
import mitt from 'mitt'

const cardEmitter = mitt()
provide('cardEmitter', cardEmitter)

cardEmitter.on('file-card-click', (payload) => {
  console.log(payload.fileName, payload.url)
})
```

| 事件 | 触发时机 | 载荷 |
|------|----------|------|
| `schedule-card-click` | 日程卡片「确认」 | `{ type, message, cardMsg, cardTraceId }` |
| `meeting-card-click` | 会议卡片「预定」 | `{ type, message, cardMsg, cardTraceId }` |
| `file-card-click` | 点击文件卡片 | `{ fileName, url }` |
| `file-save` | 文件卡片「保存到个人知识库」 | `{ fileName, url }` |
| `file-publish-skill` | 文件卡片「发布到技能市场」 | 产物完整 JSON |
| `files-send` | 自动上报未发送的文件 | `{ fileName, url }[]` |
| `wiki-info-click` | 点击知识卡片 | `{ type, fileName, url, uploadId, cardTraceId, rawData }` |
| `wiki-link-click` | 点击知识链接 | `{ type, fileName, displayName, url, uploadId, page, pages, cardTraceId, rawData }` |

## 依赖

### 必需

- `vue`：^3.5

### 可选（Markdown 渲染，二选一）

- `markstream-vue`：^2.0（默认渲染组件，注册自定义节点时也需要）
- 或通过 `markdownComponent` 传入自定义渲染组件

## License

MIT
