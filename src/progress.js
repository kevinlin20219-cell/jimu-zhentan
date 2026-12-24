// 关卡、星星、玩具和侦探等级。只算数，不碰画面，方便测试
export const LEVELS = 6; // 每章六关
export const PASS = 2; // 至少两颗星才算过关
export const CHAPTERS = ['chick', 'fox', 'owl', 'dragon', 'king'];
export const TOYS = { // 每关一件玩具，过关就得到
  chick: [['ball', '沙滩球'], ['stacker', '彩虹套圈'], ['duck', '小黄鸭'], ['abc', '字母积木'], ['rainbow', '彩虹桥'], ['teddy', '玩具熊']],
  fox: [['crayons', '蜡笔筒'], ['xylophone', '小木琴'], ['book', '图画书'], ['balloons', '一束气球'], ['telescope', '望远镜'], ['train', '小火车头']],
  owl: [['hourglass', '沙漏'], ['magnifier', '放大镜'], ['globe', '地球仪'], ['plant', '大绿植'], ['boat', '小帆船'], ['castle', '城堡']],
  dragon: [['robot', '机器人'], ['chest', '百宝箱'], ['rocket', '火箭'], ['crown', '皇冠'], ['crystal', '大宝石'], ['trophy', '最强大脑奖杯']],
  king: [['drum', '小军鼓'], ['lighthouse', '灯塔'], ['ufo', '飞碟'], ['windmill', '大风车'], ['carousel', '旋转木马'], ['throne', '怪兽王的宝座']],
};
export const RANKS = [[0, '见习侦探'], [6, '小侦探'], [18, '大侦探'], [36, '神探'], [54, '超级神探'], [72, '最强大脑'], [90, '传奇侦探']];

export const caseOf = (level) => (level < LEVELS / 2 ? 0 : 1); // 前三关用这一档较容易的题，后三关用较难的
export const starsOf = (tries) => tries.filter((t) => t === 1).length; // 第一次就答对，得一颗星

// 存档可能是空的、旧的或坏的，整理成每章一串 0～3；没过的关不在里面。
// 旧规则下 0、1 颗星也算过关，那些成绩保留，不收回玩具
export function tidy(raw) {
  return Object.fromEntries(CHAPTERS.map((id) => {
    const list = Array.isArray(raw?.[id]) ? raw[id] : [], end = list.findIndex((n) => !Number.isInteger(n) || n < 0 || n > 3);
    return [id, list.slice(0, Math.min(LEVELS, end < 0 ? list.length : end))];
  }));
}
// 六关全过以后可以一直玩下去：more 记着每章多过了几关，只有关数，没有奖励
export const tidyMore = (raw) => Object.fromEntries(CHAPTERS.map((id) => [id, Number.isInteger(raw?.[id]) && raw[id] > 0 ? raw[id] : 0]));
export const currentLevel = (levels, more, id) => (hasMedal(levels, id) ? LEVELS + more[id] : levels[id].length); // 从 0 数起
export function recordMore(levels, more, id, level) {
  if (!hasMedal(levels, id) || level < LEVELS || level > LEVELS + more[id]) throw Error(`这一关还没开：${id} ${level}`);
  more[id] = Math.max(more[id], level - LEVELS + 1);
}
export const isOpen = (levels, id, level) => level <= levels[id].length && level < LEVELS;
export const chapterStars = (levels, id) => levels[id].reduce((s, n) => s + n, 0);
export const allStars = (levels) => CHAPTERS.reduce((s, id) => s + chapterStars(levels, id), 0);
export const hasMedal = (levels, id) => levels[id].length === LEVELS;
export function rankOf(stars) {
  const i = RANKS.findLastIndex(([need]) => stars >= need), next = RANKS[i + 1];
  return { name: RANKS[i][1], from: RANKS[i][0], next: next?.[1] ?? null, to: next?.[0] ?? RANKS[i][0] };
}

// 记下一关的成绩，返回这次新得到了什么。星不够就不记，下一关也不开。重玩只会变好，不会变差
export function record(levels, id, level, stars) {
  if (!isOpen(levels, id, level)) throw Error(`这一关还没开：${id} ${level}`);
  const before = levels[id][level];
  if (before === undefined && stars < PASS) return { toy: false, gold: false, medal: false, rank: null };
  const medal = hasMedal(levels, id), rank = rankOf(allStars(levels)).name;
  levels[id][level] = Math.max(before ?? 0, stars);
  const now = rankOf(allStars(levels)).name;
  return { toy: before === undefined, gold: stars === 3 && before !== 3, medal: !medal && hasMedal(levels, id), rank: now !== rank ? now : null };
}
