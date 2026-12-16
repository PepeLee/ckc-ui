import { type Message } from "./message";
import type { Component } from 'vue';

export interface CkcAnswerProps {
    messages?: Message[];
    historyMessages?: Message[];
    customHtmlTags?: string[];
    renderCustomId?: string;
    useSource?: string; // 使用来源默认pc，移动端mobile
    markdownComponent?: Component; // 接收外部的 Markdown 渲染组件
    showFileSave?: boolean; // 使用方控制文件卡片是否展示「保存到个人知识库」，默认 true
    showPublishSkill?: boolean; // 使用方控制文件卡片是否展示「发布到技能市场」（仅 zip），默认 false
    fileDownloadToken?: string; // 使用方传入的文件下载鉴权 token，下载文件时以 jwt-token 请求头携带
    isHistory?: boolean; // 是否是历史记录，默认 false
}

/** CkcAnswer provide / FileCard inject 使用的 key */
export const CKC_IS_HISTORY = 'ckcIsHistory'