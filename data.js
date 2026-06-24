/* ============================================================
 * 《入戏》数据层
 * 5 道分流门(通用) → 4 个世界；每世界 8 道专属门 → 角色原型
 * 4 世界：古风·宫廷(court) / 赛博·不夜城(cyber) / 奇幻·荒原(fantasy) / 民国·旧梦(republic)
 *
 * 分流轴（4 条，决定进入哪个世界）：
 *   realm   : +入世(古风/民国) / -出世(赛博/奇幻)
 *   ground  : +现实(古风/民国) / -奇异(赛博/奇幻)
 *   craft   : +谋略(古风/赛博) / -本真(奇幻/民国)
 *   light   : +台前(古风/民国) / -暗处(赛博/奇幻)
 *
 * 专属轴（每世界内 2 条对立轴，定角色原型）见 WORLD_GATES。
 * ============================================================ */

// ---------- A. 分流门（5 道，通用）----------
const SPLIT_GATES = [
  {
    id: 's1',
    narration: '夜里你被一阵声音唤醒，循声而去——',
    scene: '远处似有人声，天边似有微光。',
    left:  { label: '人声鼓乐处', hint: '热闹在召唤', delta: { realm: +2, light: +1 }, glow: '#C9A063' },
    right: { label: '微光异响处', hint: '未知在低语', delta: { realm: -2, ground: -1 }, glow: '#6E7FA8' }
  },
  {
    id: 's2',
    narration: '面前两条路，你更想要——',
    scene: '一条通往熟悉的人间，一条通往未知的远方。',
    left:  { label: '脚下的土地', hint: '踏实', delta: { ground: +2, realm: +1 }, glow: '#B08A4F' },
    right: { label: '远方的迷雾', hint: '辽阔', delta: { ground: -2, realm: -1 }, glow: '#5C6E96' }
  },
  {
    id: 's3',
    narration: '若给你一样东西傍身，你选——',
    scene: '一封看不懂的旧信，一枚会发光的石头。',
    left:  { label: '一封旧信', hint: '藏着秘密', delta: { craft: +2, light: -1 }, glow: '#A6803C' },
    right: { label: '发光的石', hint: '透着异力', delta: { craft: -1, ground: -2 }, glow: '#6680A0' }
  },
  {
    id: 's4',
    narration: '你更愿意成为——',
    scene: '人群中被记住的人，或暗处看清一切的人。',
    left:  { label: '被记住的人', hint: '站在台前', delta: { light: +2, realm: +1 }, glow: '#C99A55' },
    right: { label: '看清的人',   hint: '隐于暗处', delta: { light: -2, craft: +1 }, glow: '#5E6E92' }
  },
  {
    id: 's5',
    narration: '最后，你心底真正向往的，是——',
    scene: '一段有名有姓的人间烟火，还是一场无人知晓的奇遇。',
    left:  { label: '人间烟火', hint: '有血有肉', delta: { realm: +1, ground: +1, light: +1 }, glow: '#BE934A' },
    right: { label: '无名奇遇', hint: '神秘莫测', delta: { realm: -1, ground: -1, craft: -1 }, glow: '#62749C' }
  }
];

// ---------- B. 世界库（4 个精品世界）----------
// match: 分流向量在这些轴上越契合，越可能进入该世界
// paper: 结果页报纸版式风格 key
const WORLDS = [
  {
    id: 'court',
    name: '宫廷 · 邸报',
    worldLabel: '古风 · 宫廷权谋',
    accent: '#C9A063', ink: '#3a2c14',
    paper: 'edict',                 // 古籍/邸报/卷宗
    match: { realm: +1, ground: +1, craft: +1, light: +1 },
    lore: '朱墙金瓦的深宫，一道圣旨能定人生死，一句流言能掀起腥风。这里没有局外人，踏进来，你就是棋。',
    grainTone: '#1a140a'
  },
  {
    id: 'cyber',
    name: '不夜城 · 快讯',
    worldLabel: '赛博 · 数据废都',
    accent: '#7FB7C9', ink: '#0c2a30',
    paper: 'glitch',                // 故障数字快讯/终端打印
    match: { realm: -1, ground: -1, craft: +1, light: -1 },
    lore: '霓虹从不熄灭，真相却早被数据淹没。在这座永夜之城，你的身份只是一串可以被改写的代码。',
    grainTone: '#06181c'
  },
  {
    id: 'fantasy',
    name: '荒原 · 布告',
    worldLabel: '奇幻 · 符文荒原',
    accent: '#9D8BC4', ink: '#241a38',
    paper: 'scroll',               // 羊皮卷/公会布告
    match: { realm: -1, ground: -1, craft: -1, light: -1 },
    lore: '魔法退潮的古老大陆，符文在风里低语。命运的契约写在羊皮卷上，而你的名字，刚刚被风念到。',
    grainTone: '#140e22'
  },
  {
    id: 'republic',
    name: '旧梦 · 申报',
    worldLabel: '民国 · 十里洋场',
    accent: '#C98A6A', ink: '#33201a',
    paper: 'oldpaper',             // 民国老报纸/月份牌
    match: { realm: +1, ground: +1, craft: -1, light: +1 },
    lore: '黄包车碾过湿漉漉的街，留声机里淌着旧上海的腔。乱世里人人都有两副面孔，你的另一副，正要登场。',
    grainTone: '#1c1009'
  }
];

// ---------- C. 每世界 8 道专属门 + 角色原型 ----------
// 每世界内 2 条对立轴：axisA / axisB（正负各代表一种倾向）
// roles: 按 axisA/axisB 象限定 4 个基础原型 + 极端组合可触发隐藏原型
const WORLD_GATES = {
  court: {
    // axisA: +谋(文/智) / -武(锋/力)   axisB: +显(权位) / -隐(身后名)
    axisA: 'mind', axisB: 'ambit',
    gates: [
      { id:'c1', narration:'初入宫闱，夜风穿过长廊。', scene:'你先做的第一件事是——',
        left:{label:'结交掌权之人',hint:'借势',delta:{mind:+1,ambit:+1},glow:'#C9A063'},
        right:{label:'摸清这宫规矩',hint:'蛰伏',delta:{mind:+1,ambit:-1},glow:'#9C7B3C'} },
      { id:'c2', narration:'有人递来一个秘密。', scene:'你——',
        left:{label:'收下作筹码',hint:'野心',delta:{ambit:+2},glow:'#C9A063'},
        right:{label:'装作没看见',hint:'自保',delta:{ambit:-1,mind:+1},glow:'#9C7B3C'} },
      { id:'c3', narration:'面对比你高位的人。', scene:'你——',
        left:{label:'正面相争',hint:'锋芒',delta:{mind:-2},glow:'#B5701E'},
        right:{label:'以退为进',hint:'城府',delta:{mind:+2},glow:'#9C7B3C'} },
      { id:'c4', narration:'深夜还醒着的你，在——', scene:'',
        left:{label:'研读卷宗',hint:'文',delta:{mind:+2},glow:'#C9A063'},
        right:{label:'练一套拳脚',hint:'武',delta:{mind:-2},glow:'#B5701E'} },
      { id:'c5', narration:'风波将起，你站在——', scene:'',
        left:{label:'明处执棋',hint:'担当',delta:{ambit:+1,mind:-1},glow:'#C9A063'},
        right:{label:'暗处布线',hint:'谋算',delta:{ambit:-1,mind:+1},glow:'#7E632F'} },
      { id:'c6', narration:'一道两难的旨意压下来。', scene:'你——',
        left:{label:'抗旨直谏',hint:'忠骨',delta:{mind:-1,ambit:-1},glow:'#B5701E'},
        right:{label:'迂回斡旋',hint:'权术',delta:{mind:+1,ambit:+1},glow:'#9C7B3C'} },
      { id:'c7', narration:'有人要你选边。', scene:'',
        left:{label:'押注新贵',hint:'搏一把',delta:{ambit:+2},glow:'#C9A063'},
        right:{label:'守住中立',hint:'求稳',delta:{ambit:-2},glow:'#7E632F'} },
      { id:'c8', narration:'你真正想要的，是——', scene:'',
        left:{label:'一人之下的权位',hint:'权臣',delta:{ambit:+2,mind:+1},glow:'#C9A063'},
        right:{label:'一个干净的身后名',hint:'忠良',delta:{ambit:-2,mind:-1},glow:'#7E632F'} }
    ],
    roles: [
      { key:'mou_chen',  name:'谋臣',   when:{mind:'+',ambit:'+'}, tags:['深谋','隐忍','善权术'] },
      { key:'quan_chen', name:'权臣',   when:{mind:'+',ambit:'-'}, tags:['城府','制衡','执棋人'] },
      { key:'jiang',     name:'将相',   when:{mind:'-',ambit:'+'}, tags:['锋芒','果决','敢直争'] },
      { key:'zhong',     name:'忠骨',   when:{mind:'-',ambit:'-'}, tags:['刚直','重名节','不结党'] }
    ]
  },

  cyber: {
    // axisA: +序(系统/秩序) / -破(黑客/越界)   axisB: +群(联结) / -孤(独行)
    axisA: 'order', axisB: 'bond',
    gates: [
      { id:'y1', narration:'终端在黑暗里亮起一行字。', scene:'你先——',
        left:{label:'接入主网',hint:'融入系统',delta:{order:+1,bond:+1},glow:'#7FB7C9'},
        right:{label:'切断追踪',hint:'抹去痕迹',delta:{order:-1,bond:-1},glow:'#4E8FA3'} },
      { id:'y2', narration:'一段被加密的真相摆在面前。', scene:'你——',
        left:{label:'上报给上层',hint:'守序',delta:{order:+2},glow:'#7FB7C9'},
        right:{label:'自己破解它',hint:'越界',delta:{order:-2},glow:'#3C7E92'} },
      { id:'y3', narration:'有人发来协作请求。', scene:'',
        left:{label:'组队同行',hint:'联结',delta:{bond:+2},glow:'#7FB7C9'},
        right:{label:'独自行动',hint:'孤狼',delta:{bond:-2},glow:'#3C7E92'} },
      { id:'y4', narration:'城市的噪声盖过了一切。', scene:'你选择听——',
        left:{label:'人群的心跳',hint:'共情',delta:{bond:+1,order:+1},glow:'#7FB7C9'},
        right:{label:'数据的杂音',hint:'冷静',delta:{bond:-1,order:-1},glow:'#3C7E92'} },
      { id:'y5', narration:'系统给你一个权限。', scene:'你——',
        left:{label:'按规则使用',hint:'秩序',delta:{order:+2},glow:'#7FB7C9'},
        right:{label:'用来开后门',hint:'失控',delta:{order:-2},glow:'#2F6678'} },
      { id:'y6', narration:'一个陌生信号在求救。', scene:'',
        left:{label:'伸手去救',hint:'温度',delta:{bond:+2},glow:'#7FB7C9'},
        right:{label:'当作干扰',hint:'抽离',delta:{bond:-2},glow:'#2F6678'} },
      { id:'y7', narration:'你的身份可以被改写。', scene:'你——',
        left:{label:'维持原样',hint:'真我',delta:{order:+1,bond:+1},glow:'#7FB7C9'},
        right:{label:'重写一个',hint:'幽灵',delta:{order:-1,bond:-1},glow:'#2F6678'} },
      { id:'y8', narration:'你真正想要的，是——', scene:'',
        left:{label:'让这座城运转得更好',hint:'调律',delta:{order:+2,bond:+1},glow:'#7FB7C9'},
        right:{label:'在数据里彻底自由',hint:'幽灵',delta:{order:-2,bond:-1},glow:'#2F6678'} }
    ],
    roles: [
      { key:'tuner',  name:'调律师',  when:{order:'+',bond:'+'}, tags:['理性','守序','听真相'] },
      { key:'sentinel',name:'守夜人', when:{order:'+',bond:'-'}, tags:['冷静','独行','守底线'] },
      { key:'hacker', name:'破壁者',  when:{order:'-',bond:'+'}, tags:['越界','聚义','撬系统'] },
      { key:'ghost',  name:'幽灵',    when:{order:'-',bond:'-'}, tags:['无形','自由','不留痕'] }
    ]
  },

  fantasy: {
    // axisA: +力(战/勇) / -术(法/智)   axisB: +光(守护) / -影(野性)
    axisA: 'force', axisB: 'aura',
    gates: [
      { id:'f1', narration:'符文在你掌心亮起微光。', scene:'你先——',
        left:{label:'握紧长剑',hint:'以力',delta:{force:+1,aura:+1},glow:'#9D8BC4'},
        right:{label:'低声咏唱',hint:'以术',delta:{force:-1,aura:-1},glow:'#6E5C96'} },
      { id:'f2', narration:'前方巨兽挡路。', scene:'你——',
        left:{label:'正面迎战',hint:'勇',delta:{force:+2},glow:'#9D8BC4'},
        right:{label:'设阵困它',hint:'谋',delta:{force:-2},glow:'#5C4A84'} },
      { id:'f3', narration:'村庄在火光里求救。', scene:'',
        left:{label:'冲进去守护',hint:'光',delta:{aura:+2},glow:'#9D8BC4'},
        right:{label:'借乱取所需',hint:'野',delta:{aura:-2},glow:'#5C4A84'} },
      { id:'f4', narration:'一道古老契约递到面前。', scene:'你——',
        left:{label:'以荣誉立誓',hint:'守诺',delta:{aura:+1,force:+1},glow:'#9D8BC4'},
        right:{label:'留一手退路',hint:'自由',delta:{aura:-1,force:-1},glow:'#5C4A84'} },
      { id:'f5', narration:'力量在体内躁动。', scene:'你——',
        left:{label:'锤炼筋骨',hint:'战士',delta:{force:+2},glow:'#9D8BC4'},
        right:{label:'参悟法术',hint:'法师',delta:{force:-2},glow:'#4C3C72'} },
      { id:'f6', narration:'一个弱者向你伸手。', scene:'',
        left:{label:'护他周全',hint:'骑士',delta:{aura:+2},glow:'#9D8BC4'},
        right:{label:'独行不顾',hint:'浪客',delta:{aura:-2},glow:'#4C3C72'} },
      { id:'f7', narration:'禁忌之力在诱惑你。', scene:'',
        left:{label:'以正道压制',hint:'秩序',delta:{aura:+1,force:+1},glow:'#9D8BC4'},
        right:{label:'纳为己用',hint:'逐欲',delta:{aura:-1,force:-1},glow:'#4C3C72'} },
      { id:'f8', narration:'你真正想要的，是——', scene:'',
        left:{label:'成为守护一方的英雄',hint:'守护',delta:{aura:+2,force:+1},glow:'#9D8BC4'},
        right:{label:'自由游荡于荒原',hint:'浪迹',delta:{aura:-2,force:-1},glow:'#4C3C72'} }
    ],
    roles: [
      { key:'knight',  name:'圣殿骑士',when:{force:'+',aura:'+'}, tags:['勇武','守护','重荣誉'] },
      { key:'ranger',  name:'游侠',    when:{force:'+',aura:'-'}, tags:['野性','自由','身手好'] },
      { key:'mage',    name:'秘法师',  when:{force:'-',aura:'+'}, tags:['睿智','守序','通古法'] },
      { key:'warlock', name:'契术师',  when:{force:'-',aura:'-'}, tags:['神秘','逐力','走偏锋'] }
    ]
  },

  republic: {
    // axisA: +明(台前/名流) / -暗(幕后/特工)   axisB: +义(侠骨) / -利(算计)
    axisA: 'stage', axisB: 'heart',
    gates: [
      { id:'r1', narration:'留声机在洋楼里转着。', scene:'你先——',
        left:{label:'走进舞池',hint:'登台',delta:{stage:+1,heart:+1},glow:'#C98A6A'},
        right:{label:'退到暗处',hint:'观察',delta:{stage:-1,heart:-1},glow:'#9A6549'} },
      { id:'r2', narration:'一份要命的情报到手。', scene:'你——',
        left:{label:'公之于众',hint:'敢言',delta:{stage:+2},glow:'#C98A6A'},
        right:{label:'藏进暗格',hint:'谍影',delta:{stage:-2},glow:'#7E4E36'} },
      { id:'r3', narration:'有人落难求助。', scene:'',
        left:{label:'仗义相助',hint:'侠',delta:{heart:+2},glow:'#C98A6A'},
        right:{label:'权衡利弊',hint:'算',delta:{heart:-2},glow:'#7E4E36'} },
      { id:'r4', narration:'灯红酒绿里有人敬你一杯。', scene:'你——',
        left:{label:'谈笑风生',hint:'名流',delta:{stage:+1,heart:+1},glow:'#C98A6A'},
        right:{label:'不动声色',hint:'城府',delta:{stage:-1,heart:-1},glow:'#7E4E36'} },
      { id:'r5', narration:'你最擅长的是——', scene:'',
        left:{label:'台前的光彩',hint:'名角',delta:{stage:+2},glow:'#C98A6A'},
        right:{label:'幕后的运筹',hint:'特工',delta:{stage:-2},glow:'#6E422E'} },
      { id:'r6', narration:'同伴被人构陷。', scene:'',
        left:{label:'拼命护他',hint:'有情',delta:{heart:+2},glow:'#C98A6A'},
        right:{label:'留有用之身',hint:'冷峻',delta:{heart:-2},glow:'#6E422E'} },
      { id:'r7', narration:'乱世逼你站队。', scene:'',
        left:{label:'凭良心选',hint:'热血',delta:{heart:+1,stage:+1},glow:'#C98A6A'},
        right:{label:'凭算计选',hint:'清醒',delta:{heart:-1,stage:-1},glow:'#6E422E'} },
      { id:'r8', narration:'你真正想要的，是——', scene:'',
        left:{label:'万众瞩目的一生',hint:'传奇',delta:{stage:+2,heart:+1},glow:'#C98A6A'},
        right:{label:'无人知晓的功成',hint:'隐者',delta:{stage:-2,heart:-1},glow:'#6E422E'} }
    ],
    roles: [
      { key:'star',   name:'名伶',   when:{stage:'+',heart:'+'}, tags:['风华','重情','台前人'] },
      { key:'tycoon', name:'报馆主笔',when:{stage:'+',heart:'-'}, tags:['犀利','敢言','善周旋'] },
      { key:'agent',  name:'谍影',   when:{stage:'-',heart:'+'}, tags:['隐忍','有义','走暗线'] },
      { key:'broker', name:'掮客',   when:{stage:'-',heart:'-'}, tags:['精明','冷静','算无遗'] }
    ]
  }
};

// ---------- D. 旁白文案（贯穿全程，轻旁白）----------
const NARRATION = {
  opening: [
    '每个人都有一个还没醒来的身份。',
    '推开门，看看你究竟是谁。'
  ],
  midway: [
    '门后的风，变了。',
    '你听见某个世界，正在为你翻动书页。',
    '每一次选择，都在替你写下一行命运。'
  ],
  splitDone: '你要去的世界，正在显现……',
  beforeName: '在这个世界里，你该有个名字了。',
  beforePhoto: '让我看看，你在这里会是什么模样。'
};

// ---------- E. 角色名生成池（参数化兜底，配合名字让每人不同）----------
const NAME_POOL = {
  court:    { sur:['沈','裴','谢','崔','萧','顾'], craftName:['砚之','知微','长卿','明诚','怀瑾'] },
  cyber:    { sur:['K-','陆','言','艾','零'], craftName:['07','星河','冰','Echo','Null'] },
  fantasy:  { sur:['','','',''], craftName:['风岚','艾瑞','寒霜','墨羽','银爪'] },
  republic: { sur:['白','顾','苏','林','江'], craftName:['蔷','流年','笑红','婉卿','疏影'] }
};
