import { ref, onBeforeUnmount } from 'vue';

/** 任务执行中的轮播提示语 */
const BASE_TIPS = [
  '先把家伙事儿摆开',
  '正在翻资料，一页页来',
  '正在飙脑速',
  '这不是发呆，是憋答案',
  '灵感从草稿箱往外拎',
  'CPU 已起飞，风扇在劝它冷静',
  '答案还在路上',
  '别担心，我办事，你放心',
  '没卡住，就是活儿有点细',
  '手上有活儿，心里有数',
];

/** 高峰时段（工作日 10:00-11:00 / 14:00-17:00）额外追加的一条 */
const PEAK_TIP = '高峰时间段排队较多，正在加紧处理，请稍候。';

/** 是否处于高峰时段：周一至周五 10:00-11:00 或 14:00-17:00（本地时间） */
function isPeakTime(): boolean {
  const now = new Date();
  const day = now.getDay(); // 0 表示周日
  if (day < 1 || day > 5) {
    return false;
  }
  const minutes = now.getHours() * 60 + now.getMinutes();
  return (minutes >= 600 && minutes < 660) || (minutes >= 840 && minutes < 1020);
}

function shuffle<T>(list: T[]): T[] {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * 任务执行中的提示语轮播：每 2~3 秒随机换一条，
 * 同一条不连续出现，一轮（全部展示过一遍）结束后打乱重排再继续，
 * 高峰时段把 PEAK_TIP 一并加入轮换池。
 */
export function useRunTip() {
  const tip = ref(BASE_TIPS[0]);
  /** 当前这轮剩余的提示语（一轮内不重复），抽空后重新洗牌 */
  let roundQueue: string[] = [];
  let lastTip = '';
  let timer: ReturnType<typeof setTimeout> | null = null;

  const nextTip = () => {
    if (roundQueue.length === 0) {
      roundQueue = shuffle(isPeakTime() ? [...BASE_TIPS, PEAK_TIP] : [...BASE_TIPS]);
      // 新一轮的第一条不允许与上一条重复
      if (roundQueue.length > 1 && roundQueue[0] === lastTip) {
        const swapIndex = roundQueue.findIndex((item) => item !== lastTip);
        [roundQueue[0], roundQueue[swapIndex]] = [roundQueue[swapIndex], roundQueue[0]];
      }
    }
    lastTip = roundQueue.shift() as string;
    tip.value = lastTip;
  };

  const schedule = () => {
    timer = setTimeout(() => {
      nextTip();
      schedule();
    }, 2000 + Math.random() * 1000);
  };

  const start = () => {
    if (timer !== null) {
      return;
    }
    nextTip();
    schedule();
  };

  const stop = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  onBeforeUnmount(stop);

  return { tip, start, stop };
}
