<template>
  <div class="ckc-ui-chat-wrapper">
    <div class="ckc-ui-upload-heart" v-if="uploadHeartInfo && currentMeassageViewInfo.length === 0">
      {{ uploadHeartInfo.task }} 
    </div>
    <div v-if="showProgressHead" class="ckc-ui-progress-head" @click="triggerProgress()">
      <MobileDeepThink style="margin-right: 6px;" ></MobileDeepThink>
      已完成
      <button class="ckc-ui-progress-btn">
        <img v-if="allProcessShow" src="../../assets/imgs/arrow-down.png" alt="avatar" />
        <img v-else src="../../assets/imgs/arrow-right.png" alt="avatar" />
      </button>
      <span v-if="timeConsuming" style="margin-left: 4px;">(用时:{{ formattedTimeConsuming }})</span>
    </div>
    <template v-for="(meassageGroupView, index) in currentMeassageViewInfo" :key="index">
      <div v-if="meassageGroupView.show" class="ckc-ui-main" :class="[{ 'isProgress': meassageGroupView.isProgress}]">
        <div
          class="ckc-ui-group-title"
          :class="[{ 'isProgress': meassageGroupView.isProgress, 'isInteractive': meassageGroupView.isProgress }]"
          role="button"
          tabindex="0"
          @click="toggleGroupExpand(meassageGroupView)"
          @keydown.enter.prevent="toggleGroupExpand(meassageGroupView)"
          @keydown.space.prevent="toggleGroupExpand(meassageGroupView)"
        >
          <ProgressSuccess v-if="meassageGroupView.isProgress" class="ckc-ui-group-title-icon" />
          <span class="ckc-ui-group-title-text">
            <component
              :is="markdownComponent"
              :content="meassageGroupView.groupTitle"
              :custom-html-tags="prop.customHtmlTags"
              :loading="true"
              :custom-id="prop.renderCustomId"
            />
            <!-- {{ meassageGroupView.groupTitle }} -->
          </span>
          <img class="ckc-ui-arrow-btn" v-if="meassageGroupView.isExpanded && meassageGroupView.isProgress" src="../../assets/imgs/arrow-down.png" alt="avatar" />
          <img class="ckc-ui-arrow-btn" v-if="!meassageGroupView.isExpanded && meassageGroupView.isProgress" src="../../assets/imgs/arrow-right.png" alt="avatar" />
        </div>
        <div class="ckc-ui-group-body" :class="[{ 'isProgress': meassageGroupView.isProgress, 'isExpanded': meassageGroupView.isExpanded }]">
          <CkcAnswerThinkingHead 
            :messageGroupView="meassageGroupView" 
            :currentMessageViewInfo="currentMeassageViewInfo" 
            :useSource="prop.useSource"/>
          <CkcAnswerDocuments 
            v-if="meassageGroupView.isDocumentGroup" 
            :meassageGroupView="meassageGroupView"
            @clickDocument="clickDocument" />
          <template v-else>
            <div v-show="meassageGroupView.isExpanded">  
              <div v-for="message in meassageGroupView.messageGroupInfo">
                  <div v-show="message.thinkingIsExpanded">
                    <CkcAnswerThinking 
                      v-if="message.type === MessageType.THINKING" 
                      :message="message.content as string"
                      :renderCustomId="prop.renderCustomId" 
                      :customHtmlTags="prop.customHtmlTags" />
                    <CkcAnswerToolUse 
                      v-if="message.type === MessageType.TOOL_USE" 
                      :toolUseComplete="meassageGroupView.toolUseComplete"
                      :message-info="message"
                      :command="message.command as string"
                      :message="message.content as string" />
                    <CkcAnswerToolUseSilent
                      v-if="message.type === MessageType.TOOL_USE_SILENT"
                      :toolUseComplete="meassageGroupView.toolUseComplete"
                      :command="message.command as string"
                      :message-info="message"
                      :message="message.content as string" />
                    <CkcAnswerContent 
                      v-if="message.type === MessageType.ANSWER || message.type === MessageType.EXCEPTION" 
                      :message="message.content as string"
                      :renderCustomId="prop.renderCustomId" 
                      :customHtmlTags="prop.customHtmlTags" />  
                  </div>
                </div>
              </div>
          </template>
        </div>
      </div>
    </template>
    <div v-if="humanConfirmMessage && $slots.confirm">
      <slot name="confirm" :confirmInfo="humanConfirmMessage"></slot>
    </div>
    <div v-if="taskListMessage && $slots.taskList">
      <slot name="taskList" :taskListInfo="taskListMessage"></slot>
    </div>
    <div class="ckc-ui-task-run-tip" v-if="showRunTip">
      <img class="ckc-ui-task-run-tip-loading" src="../../assets/imgs/loading1.png" alt="avatar" />
      <span class="ckc-ui-task-run-tip-title">任务执行中...</span>
      <span class="ckc-ui-task-run-tip-text">| {{ runTip }}</span>
    </div>
    <div v-if="end && $slots.actions">
      <slot name="actions" :messageViewInfo="currentMeassageViewInfo"></slot>
    </div>
  </div>
  <CkcAnswerRecommendations  @clickRecomendation="clickRecomendation" v-if="recommendations.length > 0" :messages="recommendations"  />
</template>

<script setup lang="ts">
import { watch, ref, provide, computed } from 'vue';
import  { type CkcAnswerProps, CKC_IS_HISTORY } from '../types/ckc-answer-props';
import { MessageType, type Document } from '../types/message';
import { useMessageView } from '../composables/useMessageView';
import { useRunTip } from '../composables/useRunTip';
import { formatTimeConsuming } from '../utils';
import { SHOW_FILE_SAVE_KEY, syncShowFileSave, SHOW_PUBLISH_SKILL_KEY, syncShowPublishSkill, FILE_DOWNLOAD_TOKEN_KEY, syncFileDownloadToken } from '../CompForAnswer/saveFileFormats';
import CkcAnswerThinking from './CkcAnswerThinking.vue';
import CkcAnswerToolUse from './CkcAnswerToolUse.vue';
import CkcAnswerToolUseSilent from './CkcAnswerToolUseSilent.vue';
import CkcAnswerContent from './CkcAnswerContent.vue';
import CkcAnswerThinkingHead from './CkcAnswerThinkingHead.vue';
import CkcAnswerDocuments from './CkcAnswerDocuments.vue';
import CkcAnswerRecommendations from './CkcAnswerRecommendations.vue';
import ProgressSuccess from '../../assets/imgs/progress-success.svg';
import MobileDeepThink from '../svg/mobileThink.vue';

const prop = withDefaults(defineProps<CkcAnswerProps & { showFileSave?: boolean }>(), {
  useSource: 'pc',
  showFileSave: true, // 与类型交叉声明，确保编译进运行时 props
  showPublishSkill: false,
  isHistory: false
});

// 提供 markdown 渲染组件，默认使用 markstream-vue，也可外部传入
if (prop.markdownComponent) {
  provide('markdownComponent', prop.markdownComponent);
}
// 当前是否为历史记录，供后代使用
provide(CKC_IS_HISTORY, computed(() => prop.isHistory));
// 文件保存开关：provide 给能注入的后代；sync 给 markstream 自定义节点兜底
provide(SHOW_FILE_SAVE_KEY, computed(() => prop.showFileSave));
watch(() => prop.showFileSave, (enabled) => {
  syncShowFileSave(enabled);
}, { immediate: true });
// 发布到技能市场开关：provide 给能注入的后代；sync 给 markstream 自定义节点兜底
provide(SHOW_PUBLISH_SKILL_KEY, computed(() => prop.showPublishSkill));
watch(() => prop.showPublishSkill, (enabled) => {
  syncShowPublishSkill(enabled);
}, { immediate: true });
// 文件下载鉴权 token：provide 给能注入的后代；sync 给 markstream 自定义节点兜底
provide(FILE_DOWNLOAD_TOKEN_KEY, computed(() => prop.fileDownloadToken));
watch(() => prop.fileDownloadToken, (token) => {
  syncFileDownloadToken(token ?? '');
}, { immediate: true });
const emit = defineEmits<{  
  (e: 'clickRecomendation', message: string) : void 
  (e: 'clickDocument', message: Document) : void 
}>();
const { 
  currentMeassageViewInfo,
  recommendations,
  end, 
  handleData, 
  uploadHeartInfo, 
  progressShow,
  humanConfirmMessage,
  taskListMessage,
  timeConsuming,
} = useMessageView();
const lastProcessedIndex = ref(0);
const lastProcessedHistoryIndex = ref(0);
const allProcessShow = computed(() => {
  return currentMeassageViewInfo.value.every(info => info.show);
})

const formattedTimeConsuming = computed(() => {
  return formatTimeConsuming(timeConsuming.value);
})

// 任务执行中的提示语轮播：2~3 秒换一条，同一条不连续出现，轮完打乱重排
const { tip: runTip, start: startRunTip, stop: stopRunTip } = useRunTip();
const showRunTip = computed(() => !end.value && !!prop.messages && prop.messages.length > 0);
watch(showRunTip, (visible) => {
  if (visible) {
    startRunTip();
  } else {
    stopRunTip();
  }
}, { immediate: true });

function clickRecomendation(message: string) {
  emit('clickRecomendation', message);
}

function clickDocument(message: Document) {
  emit('clickDocument', message);
}
const stopChat = () => {
  end.value = true;
  currentMeassageViewInfo.value.forEach(info => {
    if (info.thinkState === 'loading') {
      info.thinkState = 'break';
    }
  });
  // console.log('stopChat called');
}
const triggerProgress = () => {
  triggerfoldProgress(!allProcessShow.value);
};

const toggleGroupExpand = (groupView: typeof currentMeassageViewInfo.value[number]) => {
  if (!groupView.isProgress) {
    return;
  }

  groupView.isExpanded = !groupView.isExpanded;
};

// 折叠执行过程
const triggerfoldProgress = (show: boolean) => {
  if (currentMeassageViewInfo.value.length > 0) {
    currentMeassageViewInfo.value.forEach(info => {
      if (info.isProgress) {
        info.show = show
      }
    });
  }
}

defineExpose({
  stopChat
})

const showProgressHead = computed(() => {
  return end.value && currentMeassageViewInfo.value.some(info => info.isProgress);
})

watch(end, (newVal) => {
  if (newVal) {
    // console.log('end changed', newVal);
    progressShow.value = false;
    triggerfoldProgress(false)
  }
})
watch(() => prop.messages, (newVal) => {
  if (newVal && newVal.length > lastProcessedIndex.value) {
    for (let i = lastProcessedIndex.value; i < newVal.length; i++) {
      handleData(newVal[i]);
    }
    lastProcessedIndex.value = newVal.length;
  }
  // console.log('prop.messages', currentMeassageViewInfo.value);
}, { deep: true, immediate: true });

watch(() => prop.historyMessages, (newVal) => {
  if (newVal && newVal.length > lastProcessedHistoryIndex.value) {
    for (let i = lastProcessedHistoryIndex.value; i < newVal.length; i++) {
      handleData(newVal[i]);
    }
    lastProcessedHistoryIndex.value = newVal.length;
  }
}, { deep: true, immediate: true });
</script>

<style lang="scss">
  @use "../../styles/index.scss" as *;
  .#{$ckcUiPrefix}-upload-heart {
    display: flex;
    flex-direction: row;
    align-items: center;
    font-size: 14px;
    .#{$ckcUiPrefix}-loading {
      width: 20px;
      height: 20px;
      margin-right: 8px;
    }
  }
  .#{$ckcUiPrefix}-task-run-tip {
    font-size: 14px;
    line-height: 1.5;
    padding: 10px 10px 4px 8px;
    border-radius: 999px;
    letter-spacing: 0.03em;
    font-weight: 500;
    animation: ckc-ui-pulse 1.4s ease-in-out infinite;
  }
  .#{$ckcUiPrefix}-arrow-btn {
    width: 14px;
    height: 14px;
  }
  .#{$ckcUiPrefix}-chat-wrapper {
    background-color: #FFFFFF;
    padding: 16px;
    border-radius: 12px;
  }
  .#{$ckcUiPrefix}-main {
    &.isProgress {
      background-color: #f5faff;
      border-radius: 8px;
      padding: 10px 24px;
      margin-bottom: 10px;
    }
  }
 
  .#{$ckcUiPrefix}-group-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: #17204D;
    width: fit-content;

    & .markstream-vue p:first-child {
      margin: 0;
    }

    &.isProgress {
      color: #17204D;
    }

    &.isInteractive {
      cursor: pointer;
      user-select: none;
    }
  }
  .#{$ckcUiPrefix}-group-title-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    // color: #4F7DFF;
    flex-shrink: 0;

    svg {
      width: 14px;
      height: 14px;
    }
  }
  .#{$ckcUiPrefix}-group-title-text {
    line-height: 1.4;
  }
  .#{$ckcUiPrefix}-group-body {
    display: flex;
    flex-direction: column;
    &.isProgress {
      margin-left: 6px;
      background-color: #ebf0fa;
    }
    &.isExpanded {
      padding: 10px;
      margin-top: 6px;
    }
  }
  .#{$ckcUiPrefix}-task-run-tip-loading {
    width: 16px;
    height: 16px;
    margin-right: 0.35rem;
    vertical-align: middle;
    animation: ckc-ui-spin 1s linear infinite;
  }
  .#{$ckcUiPrefix}-task-run-tip-title {
    white-space: nowrap;
  }
  .#{$ckcUiPrefix}-task-run-tip-text {
    font-size: 13px;
    color: #576999;
    margin-left: 0.35rem;
  }
  .#{$ckcUiPrefix}-progress-head {
    display: flex;
    align-items: center;
    font-size: 14px;
    color: #576999;
    font-weight: 500;
    cursor: pointer;
    margin-bottom: 8px;
    background-color: #f5faff;
    width: 100%;
    padding: 10px 0 10px 4px;
    border-radius: 8px;
  }
  .#{$ckcUiPrefix}-progress-btn {
      background: none;
      border: none;
      cursor: pointer;
      outline: none;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;

      img {
        width: 16px;
        height: 16px;
      }
  }

  @keyframes ckc-ui-spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }

  @keyframes ckc-ui-pulse {
    0%, 100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-1px);
    }
  }
</style>
