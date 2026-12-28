<template>
  <div class="wrapper">
    <!-- useSource="mobile" -->
     <div class="main">
      <CkcAnswer 
        ref="ckcAnswerRef"
        :messages="messages"  
        :historyMessages="historyMessages"
        render-custom-id="docs" 
        :custom-html-tags="['custom-data', 'custom-span']"
        :show-file-save="true"
        :show-publish-skill="true"
        :is-history="false"
        @click-recomendation="recomendationAsk"
        :markdown-component="MarkdownRender"
        @click-document="documentClick">
        <template #confirm="confirmProps">
          {{ confirmProps.confirmInfo }}
          <button @click="alterMessages(confirmProps)">确认信息</button>
        </template>
        <template #taskList="taskListProps">
          {{ taskListProps.taskListInfo }}
        </template>
        <template #actions="actionsProps">
          <button @click="alterMessages(actionsProps)">清空消息</button>
        </template>
      </CkcAnswer>
     </div>

    <!-- <button @click="stopChat()">清空消息</button> -->
  </div>
</template>

<script setup lang="ts">
  import { ref, onMounted, provide } from 'vue';
  import CkcAnswer from '../../../src/components/CkcAnswer/index.ts';
  import {CustomData, CustomDataArray, CustomSpan } from '../../../src/components/CompForAnswer/index.ts';
  import mitt from 'mitt';
  import type { Message, Document } from '../../../src/components/types/message';
  import { message } from '../const/mock-data/message-file';
  import { setCustomComponents, CodeBlockNode } from 'markstream-vue';
  import { MarkdownRender } from 'markstream-vue';
  // import CustomComp from '../components/customComp.vue';

  const cardEmitter = mitt();
  provide('cardEmitter', cardEmitter);
  cardEmitter.on('schedule-card-click', (event) => {
    console.log('schedule-card-click', event)
  })
  cardEmitter.on('meeting-card-click', (event) => {
    console.log('meeting-card-click', event)
  })
  cardEmitter.on('file-card-click', (event) => {
    console.log('file-card-click', event)
  })
  cardEmitter.on('wiki-info-click', (event) => {
    console.log('wiki-info-click', event)
  })
  cardEmitter.on('wiki-link-click', (event) => {
    console.log('wiki-link-click', event)
  })
  cardEmitter.on('file-download', (event) => {
    console.log('file-download', event)
  })
  cardEmitter.on('file-save', (event) => {
    console.log('file-save', event)
  })
  cardEmitter.on('files-send', (event) => {
    console.log('files-send', event)
  })
  cardEmitter.on('file-publish-skill', (event) => {
    console.log('file-publish-skill', event)
  })
  CustomData.useSource = 'pc';
  CustomDataArray.useSource = 'pc';
  setCustomComponents('docs', {
    'custom-data': CustomData,
    'custom-data-array': CustomDataArray,
    'custom-span': CustomSpan,
    // 'markdown': MarkdownCodeBlockNode,
    'code_block': CodeBlockNode
  })
  const ckcAnswerRef = ref<InstanceType<typeof CkcAnswer> | null>(null)
  const messages = ref<Message[]>([]);
  const historyMessages = ref<Message[]>([]);
  // mock 一条 zip 产物，用于验证「发布到技能市场」按钮及 file-publish-skill 事件数据
  const zipMockMessage: Message = {
    type: 'answer',
    traceId: 'traceId_Ip-blV',
    sessionId: 'lipeipei-013_SYS03200057_20260723093103209',
    content: '<custom-data-array>[{"type":"fileinfo","filename":"测试技能产物.zip","url":"/mock/skill.zip","skillName":"demo-skill","version":"1.0.0"}]</custom-data-array>\n'
  }
  const mockMessages: Message[] = message.map(item => item as Message);
  const endIndex = mockMessages.findIndex(item => item.type === 'end');
  mockMessages.splice(endIndex > -1 ? endIndex : mockMessages.length, 0, zipMockMessage);
  function alterMessages(actionsProps: any) {
    console.log('actionsProps', actionsProps)
  }
  function stopChat() {
    ckcAnswerRef.value?.stopChat();
  }
  function recomendationAsk(message: string) {
    console.log('recomendationAsk', message)
  }
  function documentClick(message: Document) {
    console.log('documentClick', message)
  }
  onMounted(() => {
    let index = 0;
    const addMessage = () => {
      if (index < mockMessages.length) {
        messages.value.push(mockMessages[index] as Message);
        index++;
        setTimeout(addMessage, 0); // mock 场景取消延迟，便于快速验证文件卡片功能
      }
    };
    addMessage();
  });
  // onMounted(() => {
  //   // messages.value = message as Message[];
  //   historyMessages.value = message as Message[];
  // });
</script>

<style>
  .wrapper {
    display: flex;
    justify-content: center;
    background-color: burlywood;
  }
  .main {
    width: 800px;
  }
</style>

