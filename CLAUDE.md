# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

`ckc-ui` is a Vue 3 + TypeScript component library for displaying AI chat answers (streamed messages with thinking, tool calls, documents, and markdown answers). The root package builds the library; `ui-demo/` is a pnpm-workspace dev playground. Consumer-facing usage docs (props, events, slots) live in [README.md](README.md).

## Commands

- `pnpm dev` — start the ui-demo dev playground (delegates to `pnpm run -C ui-demo dev`)
- `pnpm build` — type-check (`vue-tsc -b`) and build the library to `dist/`
- `pnpm preview` — preview the built library

Use pnpm (workspace with `ui-demo` in `pnpm-workspace.yaml`). There is no test suite and no lint setup.

## Architecture

### Library layout

- `src/index.ts` — public entry: `CkcAnswer`, `CustomData`, `CustomDataArray`, `CustomSpan`, `Message`/`MessageType`/`MessageViewInfo` types, `findLastAnswerMessageViewInfo`
- `src/components/CkcAnswer/` — the answer display: `CkcAnswer.vue` orchestrates, sub-components render each message type (thinking, tool_use, tool_use_silent, answer/exception, documents, recommendations)
- `src/components/CompForAnswer/` — components rendered *inside* markdown as markstream custom nodes (FileCard, MeetingCard, ScheduleCard, WikiInfo/WikiLink, CustomData/CustomSpan)
- `src/components/composables/useMessageView.ts` — core message-grouping state machine
- `src/components/types/` — `message.ts` (data model) and `ckc-answer-props.ts` (public props)

### Message streaming and grouping (the heart of the library)

`useMessageView().handleData(message)` consumes streamed `Message` objects (`type`/`traceId`/`sessionId`/`content`) one at a time and groups them into `MessageViewInfo[]` for display. Key rules (all in `useMessageView.ts`):

- Content is appended to the previous message when `traceId` + `sessionId` + `type` all match (streamed chunks merge); otherwise a new message is pushed
- A `THINKING` message starts a new group; `TOOL_RESULT`/`TOOL_RESULT_SILENT` don't render — they mark the matching `TOOL_USE` group's `toolUseComplete`
- `RECOMMENDATIONS`, `HUMAN_CONFIRM`, `TASK_LIST`, `ANALYSIS` bypass grouping and go to dedicated refs consumed by slots/template
- On `end`/`endFlag`, `handleDataAfterEnd()` restructures groups (extracts the final answer into its own group, marks the rest as `isProgress` "执行过程" groups with generated titles)

`CkcAnswer.vue` watches the `messages`/`historyMessages` props, feeds new items to `handleData` incrementally (tracking `lastProcessedIndex`), and renders the resulting group tree. Group titles are derived from tool name or the first answer text (`getGroupTitle`).

### Markdown rendering is swappable

Default renderer is `markstream-vue` (`MarkdownRender`). Consumers can pass `markdownComponent` prop → `CkcAnswer.vue` does `provide('markdownComponent', ...)` → `CkcAnswerContent.vue`/`CkcAnswerThinking.vue` `inject` it (falling back to `MarkdownRender`). `markstream-vue` also renders the `CompForAnswer/*` components via its custom-node API (`setCustomComponents`, see ui-demo's `HomeView.vue`).

### Config-passing dual mechanism (important pattern)

Components rendered as markstream custom nodes cannot reliably use Vue `inject` (they may render outside the provide tree). So runtime config (`showFileSave`, `showPublishSkill`, `fileDownloadToken`, `isHistory`) is passed **both** ways — see `saveFileFormats.ts` for the documented flow:

1. `CkcAnswer.vue` `provide()`s a computed ref keyed by an exported `*_KEY` constant
2. Simultaneously a module-level `sync*()` function writes the value into module state (fallback)
3. The consumer component tries `inject` first, falls back to module state

Follow this same pattern when adding config that must reach FileCard-like nodes.

### Build

Vite library mode (`vite.config.ts`): entry `src/index.ts`, outputs `dist/ckc-ui.mjs` / `dist/ckc-ui.es.js` / `dist/style.css` / `dist/index.d.ts` (types rolled up by `vite-plugin-dts`). `vue`, `markstream-vue`, `mitt` are externalized. SVGs load via `vite-svg-loader` with `prefixIds` prefix `ckc-ui` (keep this prefix to avoid style collisions when embedded).

### ui-demo is not a normal consumer

`ui-demo/src/views/HomeView.vue` imports library source directly via relative paths (`../../../src/components/...`), not the built package — so dev changes hot-reload without rebuilding. It is the practical test bed; verify visual/behavioral changes there.

## Conventions

- Code comments, UI copy, and README are in Chinese; keep new comments/UI text consistent
- `postman/` and `.postman/` hold Postman collections for backend APIs this UI integrates with (reference only, not part of the build)
