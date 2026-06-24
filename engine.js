/* ============================================================
 * 《入戏》引擎层
 * 分流(5门→世界) / 专属(8门→角色原型) / 参数化文案(每人不同) / 图生图prompt
 * ============================================================ */

const SPLIT_AXES = ['realm', 'ground', 'craft', 'light'];

function emptyVec(keys) { const v = {}; keys.forEach(k => v[k] = 0); return v; }
function applyDelta(vec, delta) { Object.keys(delta).forEach(k => { vec[k] = (vec[k] || 0) + delta[k]; }); return vec; }

// ---- 分流：5 道门累积向量 → 匹配世界 ----
function worldMatchScore(world, vec) {
  let s = 0;
  Object.keys(world.match).forEach(axis => { s += (vec[axis] || 0) * world.match[axis]; });
  return s;
}
// 隐藏权重：基于向量做稳定小扰动，打破同分 + 保证各世界可达
function hiddenWeight(world, vec) {
  let h = 0; for (let i = 0; i < world.id.length; i++) h += world.id.charCodeAt(i);
  const seed = h + (vec.realm||0)*3 + (vec.ground||0)*5 + (vec.craft||0)*7 + (vec.light||0)*11;
  return ((Math.sin(seed) + 1) / 2 - 0.5) * 0.9;
}
function splitToWorld(splitVec) {
  let best = null, bestS = -Infinity;
  WORLDS.forEach(w => {
    const s = worldMatchScore(w, splitVec) + hiddenWeight(w, splitVec);
    if (s > bestS) { bestS = s; best = w; }
  });
  return best;
}

// ---- 专属：8 道门累积该世界的 2 条轴 → 定角色原型 ----
function resolveRole(worldId, roleVec) {
  const cfg = WORLD_GATES[worldId];
  const a = cfg.axisA, b = cfg.axisB;
  const sa = (roleVec[a] || 0) >= 0 ? '+' : '-';
  const sb = (roleVec[b] || 0) >= 0 ? '+' : '-';
  const role = cfg.roles.find(r => r.when[a] === sa && r.when[b] === sb) || cfg.roles[0];
  return role;
}

// ---- 参数化文案生成器（每人不同，兜底用；接文本模型则真生成）----
// 用 名字 + 世界 + 角色 做稳定散列，从多套模板里挑，保证因人而异又稳定
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h; }
function pick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }

const BIO_TPL = {
  // 每个角色 key 一组模板；{name} 会被替换成用户输入的名字
  // 古风
  mou_chen: ['{name}入宫那年，没人记得这个名字。三年后，半数奏折要先过他的眼。', '都说{name}笑里藏刀，可那把刀，从来只对得起良心。'],
  quan_chen:['朝堂之上，{name}从不抢话——因为开口的人，早被他安排好了。', '{name}手中无兵无印，却让三公九卿都睡不安稳。'],
  jiang:    ['{name}的脾气和他的刀一样直，认准的事，连圣意也敢顶回去。', '边关传来捷报那天，所有人才记起{name}这个名字。'],
  zhong:    ['{name}一生没站过队，只站过一个理字，因此得罪了半个朝廷。', '清贫一生的{name}，死后却被百姓偷偷立了长生牌。'],
  // 赛博
  tuner:    ['{name}能从十亿条噪声里，听出这座城唯一的真心跳。', '别人调音律，{name}调的是不夜城跳动的良知。'],
  sentinel: ['{name}独守着系统最后一道底线，没人知道，也没人感谢。', '深夜的城里只有{name}的终端还亮着——他在替这座城守夜。'],
  hacker:   ['{name}撬开过最森严的系统，却只为放出一个被困住的真相。', '在{name}眼里，没有打不开的门，只有不该锁的人。'],
  ghost:    ['{name}没有真实身份，也不需要——数据流里，他是自由本身。', '通缉令上找不到{name}的脸，因为他从不在同一张脸里停留。'],
  // 奇幻
  knight:   ['{name}的剑只为弱者出鞘，哪怕对面是神明。', '荒原上每一座被守住的村庄，都记得{name}立过的誓。'],
  ranger:   ['{name}居无定所，脚下没路的地方，才是他的世界。', '没人能拴住{name}，连命运的契约也只敢写一半。'],
  mage:     ['{name}通晓退潮的古法，却始终把最强的咒，留给守护。', '当符文在风里熄灭，只有{name}还记得它们最初的名字。'],
  warlock:  ['{name}与禁忌之力签过契，代价是——再也回不了头。', '人们怕{name}，却又在绝境里，第一个想起他。'],
  // 民国
  star:     ['{name}一开嗓，台下的人就忘了门外的兵荒马乱。', '聚光灯熄灭后，{name}把所有掌声，都还给了别人。'],
  tycoon:   ['{name}的笔比子弹更让权贵心惊，因为他从不说假话。', '整座洋场都怕{name}那支笔，也都偷偷等他的头条。'],
  agent:    ['{name}白天是名流，夜里是另一个人，连影子都学会了说谎。', '没人知道{name}真正效忠谁——除了他自己守住的那点义。'],
  broker:   ['{name}在乱世里左右逢源，算无遗策，唯独算漏了自己的心。', '想在洋场办成事，绕不开{name}——这是所有人的默契。']
};
const ENTRANCE_TPL = {
  mou_chen:['这局棋，该落子了。','我不争一时，我争一世。'],
  quan_chen:['朝堂的风，由我来定向。','棋手，从不上棋盘。'],
  jiang:['挡我者，先问过我的刀。','我的字典里没有退字。'],
  zhong:['头可断，名不可污。','我守的是理，不是位。'],
  tuner:['噪声太多，我只信号自己。','让这座城，安静一秒。'],
  sentinel:['底线之后，由我来守。','我在，门就不会破。'],
  hacker:['没有打不开的门。','锁住真相的人，该醒了。'],
  ghost:['你抓不住一缕数据流。','自由，是我唯一的身份。'],
  knight:['我的剑，为弱者出鞘。','以荣誉起誓。'],
  ranger:['路的尽头，才是我的起点。','别想拴住风。'],
  mage:['古法未死，它只是沉睡。','最强的咒，是守护。'],
  warlock:['代价我付，结果我要。','禁忌？那是给凡人定的。'],
  star:['好戏，才刚开场。','只要有人在听，我就唱。'],
  tycoon:['我的笔，只写真话。','头条，归我。'],
  agent:['我有很多张脸，只有一颗心。','黑暗里，我看得最清。'],
  broker:['没有我谈不成的局。','乱世里，清醒最值钱。']
};

// 小说式长文连载（每世界一组开篇，{name}/{role} 占位，分段）。报纸卡下方"本世界连载·节选"。
const STORY_TPL = {
  court: [
    ['那年宫门初开，{name}还只是个无人在意的{role}。檐角的铜铃在风里响了一夜，像是有什么旧事，要趁着这换季的风重新翻涌上来。',
     '没有人知道，这座看似铁板一块的朝堂，正在因为一个名字，悄悄裂开一道缝。而站在缝隙边上的人，正是{name}。',
     '多年以后，史官落笔至此，犹豫了很久，才在那一页的角落，添上一行小字——"是岁，{name}入局，棋始乱。"'],
    ['宫灯次第熄灭时，{name}独自留在了空荡的大殿。身为{role}，他比谁都清楚，今夜之后，有些路就再也回不了头。',
     '风从殿门灌进来，吹动案上未干的墨。他提笔，又停住——这一笔落下去，是成全，还是断送，连他自己也说不准。',
     '后来人们说，那一夜的宫城静得反常，仿佛整座王朝都屏住呼吸，在等一个叫{name}的人，做出选择。']
  ],
  cyber: [
    ['不夜城的雨从不真正落地，它们在半空就被霓虹蒸成了光。{name}站在天台边缘，作为一名{role}，他听见了这座城藏在数据底下的、第一声真实的心跳。',
     '所有人都在追逐被改写过千百遍的真相，只有他还固执地相信：在亿万条噪声之下，一定有一句话，是没被篡改过的。',
     '系统给他标了红，赏金挂上了暗网。可{name}只是拉低了帽檐——这座永夜之城，今晚注定要因为他，亮起一盏不该亮的灯。']
  ],
  fantasy: [
    ['退潮的魔法在荒原上结成了霜。{name}握紧手里的契约，身为一名{role}，他知道风刚刚念到了自己的名字。',
     '古老的符文在掌心忽明忽暗，像是在试探，又像是在认主。远处的废墟里，有什么沉睡了千年的东西，正缓缓睁开眼。',
     '吟游诗人后来把这一段编成了歌，唱遍了大陆的每一座酒馆——"荒原起风时，{name}推开了那扇，本不该被推开的门。"']
  ],
  republic: [
    ['黄包车碾过湿漉漉的霞飞路，留声机里淌着旧上海的腔。{name}撑着伞站在戏院门口，作为这场乱世里的一个{role}，他比谁都明白，今夜的好戏，才刚要开场。',
     '霓虹与枪声，名流与暗探，在这十里洋场里从来只隔着一层薄薄的窗纸。而他，恰好站在那层纸将破未破的地方。',
     '多年后有人翻出那期泛黄的旧报，头版角落里印着一行小字——"是夜，{name}登场，旧梦自此改了结局。"']
  ]
};

function genName(world, role, inputName) {
  // 有输入名字优先用输入名（贴合世界可加姓/赐名），否则参数化生成
  if (inputName && inputName.trim()) {
    return inputName.trim();
  }
  const pool = NAME_POOL[world.id];
  const seed = hashStr(world.id + role.key);
  const sur = pick(pool.sur, seed);
  const gn = pick(pool.craftName, seed >> 3);
  return sur + gn;
}

// 生成角色卡完整文案（每人不同）
function buildCharacter(world, role, inputName) {
  const charName = genName(world, role, inputName);
  const seed = hashStr((inputName || '') + world.id + role.key);
  const bio = pick(BIO_TPL[role.key] || ['{name}的故事，正等着被写下。'], seed).replace(/\{name\}/g, charName);
  const entrance = pick(ENTRANCE_TPL[role.key] || ['好戏开场。'], seed >> 5);
  // 小说式长文连载（每人不同：按名字+角色挑模板，并代入名字/身份）
  const storyArr = pick(STORY_TPL[world.id] || [['{name}的故事，正在被写下……']], seed >> 9);
  const story = storyArr.map(s => s.replace(/\{name\}/g, charName).replace(/\{role\}/g, role.name));
  return {
    story: story,
    worldId: world.id,
    worldName: world.name,
    worldLabel: world.worldLabel,
    paper: world.paper,
    accent: world.accent,
    ink: world.ink,
    grainTone: world.grainTone,
    lore: world.lore,
    charName: charName,
    publicRole: role.name,
    roleKey: role.key,
    bio: bio,
    entranceLine: entrance,
    tags: role.tags.slice()
  };
}

// ---- 图生图 prompt（后端转发，前端不放 key）----
function buildImagePrompt(world, role, hasSelfie) {
  const styleByWorld = {
    court: '古风工笔，宫廷服饰，赭金墨色，胶片做旧',
    cyber: '赛博朋克，霓虹冷调，故障质感，胶片颗粒',
    fantasy: '奇幻插画，符文光效，幽紫暗调，做旧羊皮质感',
    republic: '民国月份牌画风，暖褐复古，老照片做旧'
  };
  const base = `${styleByWorld[world.id]}，身份「${role.name}」，半身肖像，电影感氛围光，报纸刊登照片质感，半调网点`;
  if (hasSelfie) {
    return { mode: 'img2img', prompt: base + '，保留参考人脸特征与神态', denoising_strength: 0.58, note: '自拍仅作结构引导，即用即弃不留存' };
  }
  return { mode: 'txt2img', prompt: base };
}

// 文本模型 prompt（spec 第七节 JSON）
function buildTextPrompt(world, role, inputName) {
  return `你是"世界铸造官"。已知：用户真名「${inputName || '未填'}」，所选世界「${world.worldLabel}」，` +
    `由穿门得出的角色定位「${role.name}」(${role.tags.join('、')})。` +
    `为 ta 生成独一无二的角色卡，文案因人而异、贴合世界，不要套话。只返回 JSON：` +
    `{"char_name":"角色名","public_role":"公开身份","entrance_line":"登场白15字内","bio":"小传60-100字","tags":["标签1","标签2","标签3"]}`;
}

window.Engine = {
  SPLIT_AXES, emptyVec, applyDelta,
  splitToWorld, resolveRole, buildCharacter, buildImagePrompt, buildTextPrompt
};
