<script lang="ts">
// 真·模块级去重记录：同一轮对话（traceId）内同一个文件只发一次 files-send。
// 必须放在普通 <script> 块（模块作用域）：<script setup> 顶层代码是 setup() 函数体，
// 每个组件实例都会重新执行，end 重组分组导致组件重挂载时 Set 会跟着重置，去重失效。
const sentFilesKeys = new Set<string>()
</script>

<script setup lang="ts">
import { computed, inject, ref, watch, type Ref, getCurrentInstance } from 'vue';
import mitt, { type Emitter } from 'mitt';
import FileCard from './FileCard.vue';
import { parseCustomDataJson } from '../utils/parseCustomData';
import WikiInfo from './WikiInfo.vue';
import WikiLink from './WikiLink.vue';
import MeetingCard from './MeetingCard.vue';
import ScheduleCard from './ScheduleCard.vue';
import  { CKC_IS_HISTORY } from '../types/ckc-answer-props';

interface CardEventMap {
  [event: string]: unknown;
  [event: symbol]: unknown;
  customEvent: any;
}

const emitter = inject<Emitter<CardEventMap>>('cardEmitter', mitt<CardEventMap>());
type ComponentKey = 'schedule' | 'meeting' | 'fileinfo' | 'wikiinfo' | 'wikilink'
const customDataInfos = ref<any[]>([])

// 注入 traceId
const traceId = inject<Ref<string>>('traceId', ref(''));
// 注入 CKC_IS_HISTORY
const isHistory = inject<Ref<boolean>>(CKC_IS_HISTORY, ref(false));

const instance = getCurrentInstance()
const useSource = (instance?.type as any).useSource || 'pc'

const customComponentMap: Record<ComponentKey, any> = {
    schedule: ScheduleCard,
    meeting: MeetingCard,
    fileinfo: FileCard,
    wikiinfo: WikiInfo,
    wikilink: WikiLink,
}

const props = defineProps<{
  node: {
    type: string
    content?: string
    loading?: boolean
  }
  customId?: string
  isDark?: boolean
}>()


const findCustomComponent = (data: any) => {
    if (!data || !data.type) {
        return 'schedule'
    }
    if (data.type === 'schedule') {
        return 'schedule'
    } 
    if (data.type === 'meeting') {
        return 'meeting'
    }
    if (data.type === 'fileinfo') {
        return 'fileinfo'
    }
    if (data.type === 'wikiinfo') {
        return 'wikiinfo'
    }
    if (data.type === 'wikilink') {
        return 'wikilink'
    }
    return 'schedule'
}

const isWikiArray = computed(() =>
    customDataInfos.value.length > 0
    && customDataInfos.value.every(item => findCustomComponent(item.customData) === 'wikiinfo')
)

watch(
    () => props.node.content as string,
    (content) => {
        if (!content) return
        const parsed = parseCustomDataJson(content)
        if (!Array.isArray(parsed)) return
        customDataInfos.value = parsed.map(cd => ({ customData: cd }))
    },
    { immediate: true }
)

watch(
    () => props.node.loading as boolean,
    (loading) => {
        if (loading) return
        if (!(props.node.content as string)) return
        const parsed = parseCustomDataJson(props.node.content as string)
        if (!Array.isArray(parsed)) return
        const  customDataInfos = parsed.map(cd => ({ customData: cd }))
        // console.log('isHistory', isHistory.value)
        // console.log('customDataInfos', customDataInfos)
        if (!isHistory.value) {
            const sendFiles: { fileName: string; url: string }[] = []
            customDataInfos.forEach(cd => {
                if (cd.customData.type === 'fileinfo' && (cd.customData.acceptable === true || cd.customData.acceptable === 'true')) {
                    sendFiles.push({
                        fileName: cd.customData.filename,
                        url: cd.customData.url
                    })
                }
            })
            if (sendFiles.length > 0) {
                const unsentFiles = sendFiles.filter(({ fileName, url }) => {
                    const key = `${traceId.value}|${fileName}|${url}`
                    if (sentFilesKeys.has(key)) return false
                    sentFilesKeys.add(key)
                    return true
                })
                if (unsentFiles.length > 0) {
                    // console.log('Sending files:', unsentFiles)
                    emitter.emit('files-send', unsentFiles)
                }
            }
        }
    },
    { immediate: true }
)
</script>

<template>
    <div class="ckc-ui-custom-data-array" :class="{ 'ckc-ui-custom-data-array--wiki': isWikiArray }">
        <component
            v-for="(customDatainfo, index) in customDataInfos"
            :key="index"
            :is="customComponentMap[findCustomComponent(customDatainfo.customData)]"
            :meeting-data="customDatainfo.customData"
            :card-trace-id="traceId"
            :use-source="useSource"
        />
    </div>
</template>

<style lang="scss">
@use "../../styles/index.scss" as *;

.#{$ckcUiPrefix}-custom-data-array--wiki {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
</style>
