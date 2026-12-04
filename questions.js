export const questions = [
  {
    title: "刷到一个离谱视频，转发时会配哪句？",
    a: "你怎么被拍到了",
    b: "糟了，怎么像我"
  },
  {
    title: "群里刚发了合照，第一眼放大看哪儿？",
    a: "看自己的脸，想知道能不能发",
    b: "看朋友的脸，想知道能不能做表情包"
  },
  {
    title: "收到一条 59 秒的语音，先干嘛？",
    a: "悄悄转文字，瞄一眼有没有正事",
    b: "戴耳机听，光看字哪能知道 TA 有多气"
  },
  {
    title: "约饭时朋友说「我随便」，接下来会怎样？",
    a: "打开收藏夹，直接甩三家店",
    b: "回个「我也随便」，十分钟后还没定"
  },
  {
    title: "翻朋友朋友圈，手滑赞了三年前的照片。",
    a: "秒取消，然后盯着屏幕祈祷",
    b: "顺手评论「考古队到此一游」"
  },
  {
    title: "换头像时发给朋友看，大概率会发什么？",
    a: "三张几乎一样的自拍，非要朋友选一张",
    b: "一只看起来欠了很多钱的小猫"
  },
  {
    title: "在群里发了个梗，三分钟一个人都没回。",
    a: "再补一句「这不好笑吗？」",
    b: "悄悄撤回，当自己今天没来过"
  },
  {
    title: "凌晨两点，朋友突然发来一句「睡了吗？」",
    a: "没睡，你怎么了",
    b: "没睡，有瓜你就快讲"
  },
  {
    title: "人已经躺下了，朋友说「我到楼下了，吃宵夜吗？」",
    a: "等三分钟，睡裤外面套条裤子就来",
    b: "买完上来吃，我负责开门"
  }
];

const originalQuestions = [
  {
    title: "朋友说“我快到了”，我通常在哪？",
    a: "早到了，已经选好座位",
    b: "还在家，正在找钥匙"
  },
  {
    title: "在群里发了个梗，三分钟没人回，我会？",
    a: "默默撤回，假装没发过",
    b: "自己再发一句“笑死”"
  },
  {
    title: "周五晚上，朋友突然说“出来玩”，我会？",
    a: "先问地址，人已经在穿鞋",
    b: "婉拒了，睡衣已经换上"
  }
];

export function questionsFor(count) {
  return count === originalQuestions.length ? originalQuestions : questions;
}

export const tasteQuizId = "taste-v1";
export const tasteQuestions = [
  {
    label: "豆腐脑", title: "豆腐脑吃什么口味？",
    choices: { a: "甜的", b: "咸的", c: "辣的", d: "都吃" },
    same: "老板，照样来两碗", different: "开场就散伙"
  },
  {
    label: "粽子", title: "粽子吃甜的还是咸的？",
    choices: { a: "甜的", b: "咸的", c: "都吃" },
    same: "最后一个，手慢无", different: "只有粽叶达成共识"
  },
  {
    label: "火锅蘸料", title: "吃火锅用什么蘸料？",
    choices: { a: "香油碟", b: "麻酱碟", c: "干碟", d: "随心所欲" },
    same: "料台派个代表", different: "锅没开，碟先分家"
  },
  {
    label: "辣度", title: "你有多能吃辣？",
    choices: { a: "一点不吃", b: "微辣就好", c: "无辣不欢" },
    same: "点菜可以代答", different: "无法同桌共辣之人"
  },
  {
    label: "汤圆", title: "汤圆喜欢什么馅？",
    choices: { a: "黑芝麻", b: "鲜肉", c: "都吃" },
    same: "一锅都是自己人", different: "一碗甜点，一碗正餐"
  },
  {
    label: "西瓜", title: "西瓜吃脆瓤还是沙瓤？",
    choices: { a: "脆瓤", b: "沙瓤", c: "都吃" },
    same: "瓜能分，瓜心不让", different: "这瓜得买俩"
  },
  {
    label: "番茄炒蛋", title: "番茄炒蛋加糖还是加盐？",
    choices: { a: "加糖，做甜口", b: "加盐，做咸口", c: "都吃" },
    same: "一盘菜，两碗饭", different: "谁家这么吃？"
  },
  {
    label: "香菜", title: "你吃香菜吗？",
    choices: { a: "爱吃", b: "有就吃", c: "一定挑掉" },
    same: "外卖备注直接复制", different: "挑出来挑出来"
  },
  {
    label: "生食", title: "你吃刺身这类生食吗？",
    choices: { a: "无法接受", b: "爱吃", c: "浅尝一口" },
    same: "动筷全靠眼神", different: "点个火锅"
  }
];
