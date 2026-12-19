'use strict';

const categories = {
  tea: ['品茶時光', '分泡計時・抹茶', '♨', '#e5eadb'],
  coffee: ['手沖咖啡', '分段注水・風味紀錄', '☕︎', '#eee1d1'],
  air: ['氣炸料理', '溫度・時間・分步做法', '♧', '#f3dfce'],
  yogurt: ['自製優格', '配方・發酵時間', '♢', '#f1e7ce'],
  recipes: ['私人食譜', '食材比例・收藏', '▤', '#e9e3d9'],
  fitness: ['健身訓練', '組間休息・運動紀錄', '↟', '#dce8de']
};
const teaSteps = times => times.map((seconds, index) => ['第' + '一二三四五六七'[index] + '泡', seconds, '計時結束後出湯']);
const presets = [
  {id:'garlic-lemon-salmon',group:'air',name:'氣炸香蒜檸檬鮭魚',metrics:[1,0,180],steps:[]},
  {id:'chicken-breast',group:'air',name:'優格嫩雞胸',metrics:[1,0,180],steps:[]},
  {id:'sweet-potato',group:'air',name:'低溫慢烤地瓜',metrics:[1,0,160],steps:[]},
  {id:'honey-potato',group:'air',name:'先蒸後烤蜜地瓜',metrics:[1,0,200],steps:[]},
  {id:'tianchi', group:'tea', name:'天池高山茶', metrics:[6,150,95], steps:teaSteps([60,50,60,80,110,140,170])},
  {id:'osmanthus-oolong',group:'tea',name:'小茶栽堂 桂花烏龍茶',metrics:[5,150,95],notes:'110 g 散茶，天然桂花與烏龍茶。先用熱水溫壺，秤取 5 g 茶葉（桂花均勻分布）；不必洗茶。每泡注入 150 g、95°C 熱水，依計時出湯並倒乾。建議 5–7 泡，後兩泡視茶味決定。茶太淡可試 6 g；太苦澀可改 90°C 或縮短時間；緊揉球形茶可將第一泡延長至 60 秒。以實際口感調整，此為建議配方，非原廠七泡設定。',steps:teaSteps([45,35,45,60,90,120,180])},
  {id:'jinxuan',group:'tea',name:'金萱',metrics:[3,150,85],steps:teaSteps([45,45,70,90,120,180])},
  {id:'matcha',group:'tea',name:'鏡面抹茶',steps:[]},
  {id:'matcha-latte',group:'tea',name:'抹茶拿鐵',steps:[]},
  {id:'oolong', group:'tea', name:'阿里山烏龍', metrics:[6,150,92], steps:teaSteps([40,50,60,70,80,90,100])},
  {id:'hongyu', group:'tea', name:'台茶 18 號紅玉', metrics:[5,150,90], steps:teaSteps([40,30,45,60,75,90,105])},
  {id:'pour', group:'coffee', name:'V60 日常手沖', metrics:[15,240,92], steps:[
    ['悶蒸',35,'注水至 45 g'],
    ['第二段',35,'注水至 120 g'],
    ['第三段',35,'注水至 180 g'],
    ['最後一段',55,'注水至 240 g，等待滴濾完成']
  ]},
  {id:'toast', group:'air', name:'氣炸厚片吐司', metrics:[1,0,180], steps:[['第一面',180,'翻面'],['第二面',120,'金黃即可取出']]},
  {id:'satay', group:'air', name:'沙嗲雞腿排', metrics:[2,0,190], steps:[['第一面',480,'翻面'],['第二面',480,'確認中心溫度達 74 °C']]},
  {id:'burdock', group:'air', name:'酥脆牛蒡絲（回烤）', metrics:[1,0,180], steps:[]},
  {id:'yogurt', group:'yogurt', name:'原味優格', metrics:[1000,50,42], notes:'使用已殺菌的鮮奶與含活菌的原味優格，依優格機或菌種說明操作。發酵完成後冷藏。',steps:[['發酵',28800,'維持設定溫度，完成後冷藏']]},
  {id:'shrimp-scrambled-eggs',group:'recipes',name:'港式滑蛋蝦仁',serves:2,steps:[]},
  {id:'strength', group:'fitness', name:'肌力訓練', steps:[['組間休息',90,'休息結束後開始下一組'],['訓練間隔',45,'自訂每組訓練時間']]}
];
const fields = {
  tea: ['茶葉（g）','水量（g）','水溫（°C）'],
  coffee: ['咖啡粉（g）','總水量（g）','水溫（°C）'],
  air: ['份量','備用欄位','溫度（°C）'],
  yogurt: ['鮮奶（g）','原味優格（g）','發酵溫度（°C）']
};
const storageKey = 'ra-life-lab-v1';
const localDay=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const defaults = () => ({
  version:1, mode:'ios',
  custom:[], favorites:[], history:[], overrides:{}, teaProgress:{}
});
function migrateData(data) {
  const {teaMode, timerModeVersion, timer, ...saved} = data;
  return {...saved, mode:'ios'};
}
const id = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const duration = n => Number.isInteger(n) && n >= 1 && n <= 359999;
const validMetrics = values => Array.isArray(values) && values.length === 3 && values.every(n => Number.isFinite(n) && n >= 0 && n <= 100000);
const validSteps = steps => Array.isArray(steps) && steps.length <= 20 && steps.every(step =>
  Array.isArray(step) && typeof step[0] === 'string' && duration(step[1]) && typeof step[2] === 'string');
function validate(data) {
  if (!object(data) || data.version !== 1 || !['ios','web'].includes(data.mode) ||
      !Array.isArray(data.custom) || !Array.isArray(data.favorites) || !Array.isArray(data.history) || !object(data.overrides)) return false;
  const known = new Set(presets.map(item => item.id));
  for (const item of data.custom) {
    if (!object(item) || typeof item.id !== 'string' || !/^[a-z0-9-]+$/.test(item.id) || known.has(item.id) ||
        typeof item.name !== 'string' || !item.name.trim()) return false;
    if (item.group === 'tea') {
      if (!validMetrics(item.metrics) || !validSteps(item.steps) || item.steps.length !== 7) return false;
    } else if (item.group === 'recipes') {
      if (!Number.isFinite(item.serves) || item.serves <= 0 || typeof item.notes !== 'string' ||
          !Array.isArray(item.ingredients) || !item.ingredients.length || !item.ingredients.every(row =>
            Array.isArray(row) && typeof row[0] === 'string' && Number.isFinite(row[1]) && row[1] > 0 && typeof row[2] === 'string') ||
          !validSteps(item.steps) || item.steps.length > 1) return false;
    } else return false;
    known.add(item.id);
  }
  for (const [key, value] of Object.entries(data.overrides)) {
    const item = presets.find(preset => preset.id === key);
    if (!item || !object(value) || !validSteps(value.steps) || value.steps.length !== item.steps.length ||
        (item.metrics && !validMetrics(value.metrics))) return false;
  }
  return data.favorites.every(key => known.has(key)) && data.history.every(record => object(record) &&
    typeof record.title === 'string' && typeof record.note === 'string' &&
    ['note','ios','web'].includes(record.kind) && Number.isFinite(record.at) && Math.abs(record.at) <= 8.64e15 &&
    (record.kind === 'note' || duration(record.seconds)));
}
let state = defaults();
let startupWarning = '';
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (!validate(parsed)) throw new Error('Invalid storage');
    state = migrateData(parsed);
    try {localStorage.setItem(storageKey,JSON.stringify(state));} catch {}
  }
} catch {
  startupWarning = '無法讀取本機資料，目前使用預設內容。';
}

const screen = document.querySelector('#screen');
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[ch]);
const all = () => [...presets.map(item => {
  const override = state.overrides[item.id];
  if (!override) return item;
  const metrics = item.metrics ? override.metrics : undefined;
  const steps = item.steps.map(([name,,description], index) => [name,override.steps[index][1],description]);
  return {...item,metrics,steps};
}), ...state.custom];
const get = itemId => all().find(item => item.id === itemId);
const attr = escape;
const fmt = new Intl.NumberFormat('zh-TW',{maximumFractionDigits:3});
const number = (name, value, min=1, max=359999, step=1) =>
  '<input required type="number" inputmode="' + (step === 1 ? 'numeric' : 'decimal') + '" name="' + name +
  '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + attr(value) + '">';
const label = (name, control) => '<label>' + escape(name) + control + '</label>';
const timeLabel = seconds => seconds >= 3600 && seconds % 3600 === 0 ? seconds / 3600 + ' 小時' :
  seconds >= 60 && seconds % 60 === 0 ? seconds / 60 + ' 分鐘' : seconds + ' 秒';
const page = (title, desc='', back='') => '<div class="pagehead">' +
  (back ? '<a class="back" href="#' + attr(back) + '">‹ 返回</a>' : '') +
  '<h1>' + escape(title) + '</h1>' + (desc ? '<p class="muted">' + escape(desc) + '</p>' : '') + '</div>';
const timerHint = '<p class="muted">透過 iPhone 原生計時器響鈴。捷徑執行後會開回這一頁。</p>';
const stepTime = text => '<strong class="step-time">' + text + '</strong>';

function shortcutURL(seconds, {route, step, custom=false}) {
  const returnURL = new URL(location.href);
  returnURL.search = "";
  returnURL.hash = "";
  returnURL.searchParams.set('timer-page',route);
  if (step !== undefined) returnURL.searchParams.set('timer-step',step);
  if (custom) returnURL.searchParams.set('timer-seconds',seconds);
  const params = {name:'Life Lab Timer', input:'text', text:seconds};
  for (const outcome of ['success','cancel','error']) {
    returnURL.searchParams.set('timer-return',outcome);
    params['x-'+outcome] = returnURL.href;
  }
  const query = Object.entries(params).map(([key,value]) => key+'='+encodeURIComponent(value)).join('&');
  return 'shortcuts://x-callback-url/run-shortcut?' + query;
}
function timerLink(seconds, destination, name, text='啟動計時器') {
  return '<a class="button primary timer-action" href="'+attr(shortcutURL(seconds,destination))+
    '" aria-label="'+attr(name ? name+'，'+text+'，'+timeLabel(seconds) : text)+'">'+escape(text)+'</a>';
}

function notify(message) {
  const notice = document.querySelector('#notice');
  notice.textContent = message;
  clearTimeout(notify.timeout);
  notify.timeout = setTimeout(() => { notice.textContent = ''; }, 4400);
}
function save(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    state = next;
    return true;
  } catch {
    notify('儲存失敗。請確認裝置儲存空間或瀏覽器設定。');
    return false;
  }
}
function home() {
  return '<section class="hero"><div class="hero-art" aria-hidden="true"></div><p class="eyebrow">PERSONAL LIFESTYLE STUDIO</p>' +
    '<h1>R &amp; A Life Lab</h1><p>讓日常生活更有樂趣</p><a class="quick" href="#item/tianchi">泡一壺天池高山茶</a></section>' +
    '<h2 class="section-title">日常工具</h2><div class="grid">' +
    Object.entries(categories).map(([key,[name, desc, icon, shade]]) =>
      '<a class="tile" href="#' + key + '"><span class="glyph" aria-hidden="true" style="--shade:' + shade + '">' +
      icon + '</span><h3>' + name + '</h3><p>' + desc + '</p></a>').join('') + '</div>';
}
function itemList(items, empty) {
  return items.length ? '<div class="grid">' + items.map(item =>
    '<a class="tile" href="#item/' + attr(item.id) + '"><span class="glyph" aria-hidden="true" style="--shade:' +
    categories[item.group][3] + '">' + categories[item.group][2] + '</span><h3>' + escape(item.name) +
    '</h3><p>' + (item.group==='air' ? (recipeCards[item.id]?.temperatureLabel || item.metrics[2]+'°C')+' ・ '+airTime(item) : recipeCards[item.id]?.summary || (recipeCards[item.id]?.facts && item.group==='tea' ? '抹茶 ・ '+recipeCards[item.id].facts[2][1] : categories[item.group][0])) + '</p></a>').join('') + '</div>' : '<div class="panel muted">' + empty + '</div>';
}
function category(group) {
  const add = group === 'tea' || group === 'recipes';
  return page(...categories[group].slice(0,2), 'home') +
    (add ? '<p class="section-title"><a class="button" href="#edit/' + group + '">＋ ' + (group === 'tea' ? '新增茶葉' : '新增食譜') + '</a></p>' : '') +
    itemList(all().filter(item => item.group === group), '新增食譜後就會顯示在這裡。') +
    (group === 'recipes' ? '<p class="section-title muted">可從設定匯出食譜檔，交給另一支手機匯入。</p>' : '');
}
function metricInputs(item) {
  if (!item.metrics) return '';
  return '<div class="fields">' + item.metrics.map((value,i) => item.group === 'air' && i === 1 ? '' :
    label(item.id==="jinxuan" && i===1?"水量（ml）":fields[item.group][i], number('metric'+i, value, 0.1, 100000, 'any'))).join('') + '</div>';
}
function timingInputs(item) {
  return '<div class="fields">' + item.steps.map(([title, seconds],i) =>
    label(title + '（秒）', number('step'+i, seconds))).join('') + '</div>';
}
function teaProgress(itemId) {
  const progress = state.teaProgress?.[itemId], day = localDay();
  const done = progress?.day === day && Array.isArray(progress.done) ?
    [...new Set(progress.done.filter(index => Number.isInteger(index) && index >= 0 && index < get(itemId).steps.length))] : [];
  return {day,done};
}
function teaSave(itemId, progress) {
  return save({...state,teaProgress:{...state.teaProgress,[itemId]:progress}});
}
function teaPanel(item) {
  const progress = teaProgress(item.id);
  const count = progress.done.length;
  return '<section class="panel"><div class="row spread"><h2>計時器</h2><span role="status">已完成 '+count+' / '+item.steps.length+'</span></div>' +
    '<p class="muted">捷徑啟動成功後會自動標記已完成。點「已完成」可取消標記。</p>' +
    '<progress max="'+item.steps.length+'" value="'+count+'" aria-label="沖泡進度"></progress>' +
    item.steps.map(([name,seconds],index) => {
      const done = progress.done.includes(index);
      return '<div id="timer-step-'+index+'" class="step brew-step" tabindex="-1">' +
        '<div class="brew-label"><h3>'+escape(name)+'</h3>'+stepTime(seconds+' 秒')+'</div>' +
        timerLink(seconds,{route:'item/'+item.id,step:index},name) +
        '<button type="button" data-tea-check="'+index+'" data-tea-id="'+attr(item.id)+'" aria-pressed="'+done+
        '" aria-label="'+escape(name+(done?'取消完成':'確認完成'))+'">'+(done?'已完成':'完成')+'</button></div>';
    }).join('') +
    '<div class="row"><button type="button" data-tea-reset="'+attr(item.id)+'">重新泡一壺</button></div></section>';
}
const sweetPrep = ['刷洗分批','用刷子洗掉泥沙，保留外皮。大小相近的地瓜一起烤，避免小顆先熟透。'];
const matchaPrep = ['過篩調膏','把抹茶粉篩入寬口杯或小碗。從熱水中取 10–15 ml，用小湯匙或關機的奶泡器拌成無顆粒的濃膏。'];
const recipeCards = {
  'garlic-lemon-salmon': {
    summary:'11–12 分鐘', temperatureLabel:'180 → 200°C',
    facts:[['氣炸溫度','180 → 200°C'],['氣炸時間','11–12 分鐘'],['份量','輪切鮭魚 1 片']],
    ingredients:[['帶皮帶骨輪切鮭魚','1 片（約 2.5–3 cm 厚）'],['鹽','¼ 小匙'],['黑胡椒','適量'],['蒜粉','¼ 小匙'],['橄欖油','½ 小匙（可省略）'],['檸檬汁','1 小匙'],['無鹽奶油','5 g（選用）'],['蔥花','少許（選用）']],
    method:[
      ['擦乾','鮭魚完全解凍後，用廚房紙巾吸乾兩面水分。'],
      ['調味','兩面均勻撒鹽、黑胡椒、蒜粉，薄薄抹橄欖油，靜置；檸檬汁留到起鍋後再加。','10 分鐘'],
      ['預熱氣炸鍋','預熱至 180°C，炸籃若怕沾黏可薄薄刷油。','3 分鐘'],
      ['第一階段：180°C','鮭魚平放炸籃，不包錫箔紙，第 6 分鐘時輕輕翻面。','8 分鐘'],
      ['第二階段：200°C','高溫讓表面微焦。測量最厚處魚肉中心（避開骨頭）達 63°C；未達則改用 180°C 每次補烤 1–2 分鐘，至熟透。','3–4 分鐘'],
      ['起鍋調味','趁熱放上奶油、淋檸檬汁，再撒蔥花；靜置片刻即享用。','2 分鐘']
    ],
    tip:'以已解凍、約 2.5–3 cm 厚的輪切鮭魚為基準。氣炸時間會因厚度、初始溫度與氣炸鍋功率而異。直接放炸籃能保留熱風循環；整片包錫箔紙容易變成蒸魚口感。不必額外加太多油。變化口味：日式鹽烤可省略蒜粉與奶油；味噌燒以味噌 2 小匙、味醂 1 小匙、清酒 1 小匙調勻，最後 3 分鐘刷上；蔥蒜風味可起鍋後淋醬油 2 小匙、蒜末、蔥花與少許香油。'
  },
  'shrimp-scrambled-eggs': {
    summary:'瓦斯爐・15–20 分鐘・2 人份',
    facts:[['份量','2 人份'],['總時間','15–20 分鐘'],['火候','中大火 → 中小火']],
    ingredients:[['野生沙蝦仁','140 g'],['雞蛋','3 顆'],['青蔥','1 根'],['食用油','1½ 大匙'],['蛋液用鹽','¼ 小匙'],['蛋液用白胡椒粉','少許'],['蛋液用冷水','1 大匙'],['蛋液用太白粉','½ 小匙'],['醃料・米酒','1 小匙'],['醃料・鹽','少許'],['醃料・太白粉','½ 小匙'],['醃料・白胡椒粉','少許']],
    method:[
      ['處理並醃蝦仁','去除腸泥、沖洗後用廚房紙巾吸乾。加入米酒、鹽、太白粉及白胡椒粉拌勻，冷藏醃漬。','10 分鐘',[['醃漬',[600]]]],
      ['調製蛋液','將蛋液用太白粉與冷水先攪勻，再加入雞蛋、鹽、白胡椒粉與切好的蔥花，攪拌均勻。'],
      ['先炒蝦仁','不沾鍋加入 ½ 大匙油，以中大火炒蝦仁至變色、中心不透明且熟透，盛起備用；依蝦仁大小調整時間。','1–2 分鐘',[['先炒蝦仁',[60,120]]]],
      ['中小火製作滑蛋','將熟蝦仁拌入蛋液，鍋中加入剩餘 1 大匙油，用中小火加熱後倒入蛋液。待底部稍凝固，用鍋鏟從外往內輕輕推疊，不要快速翻攪。','40–90 秒',[['滑蛋',[40,60,90]]]],
      ['關火盛盤','蛋液即將完全凝固時關火，利用餘溫讓雞蛋熟透，立即盛盤，保留柔嫩口感。']
    ],
    tip:'蝦仁吸乾水分、蛋液加少量太白粉水，並分開控制蝦與蛋的火候，是嫩滑的關鍵。計時只是參考，仍需依實際熟度調整。喜歡奶油香氣，可將第二次用油換成 10 g 無鹽奶油。以一盒 140 g 蝦仁搭配 3 顆雞蛋，若蝦仁特價 NT$47，整道料理估計約 NT$65–75。'
  },
  'sweet-potato': {
    summary:'40–60 分鐘', yieldText:'1 批',
    ingredients:[['帶皮地瓜','大小相近']],
    method:[sweetPrep,['低溫慢烤','洗淨後直接放入氣炸鍋，以 160°C 烤至中心鬆軟。','40–60 分鐘']],
    tip:'這個做法不需高壓鍋。地瓜較小時，可從第 40 分鐘開始確認熟度。',
    related:['honey-potato','改用高壓鍋先蒸再烤']
  },
  'honey-potato': {
    summary:'10–15 分鐘', yieldText:'1 批',
    ingredients:[['帶皮地瓜','大小相近'],['高壓鍋用水','1.5–2 杯']],
    method:[sweetPrep,['架高蒸煮','鍋底加水，放上蒸架，將地瓜交錯疊放在架上。'],
      ['高壓蒸熟','瓦斯爐用高壓鍋達到工作壓力後，依地瓜大小點選時間，啟動 iPhone 原生倒數。',null,
        [['中小型',[720,900]],['大型',[1080,1200]]]],
      ['自然洩壓','讓高壓鍋自然洩壓，確認完全洩壓後再開蓋。'],
      ['高溫烤出蜜','移入氣炸鍋，以 200°C 烤至表皮出蜜。','10–15 分鐘']],
    tip:'上方時間只計最後的氣炸階段。備餐時另留升壓、蒸煮和自然洩壓的時間。',
    related:['sweet-potato','直接用氣炸鍋低溫慢烤']
  },
  'chicken-breast': {
    summary:'13–15 分鐘', yieldText:'1 片',
    ingredients:[['雞胸肉','250–300 g'],['鹽','½ 小匙'],['糖','⅓ 小匙'],['黑胡椒','適量'],['蒜粉或蒜泥','適量'],['橄欖油','1 小匙'],['醬油','1 小匙'],['米酒（可省略）','1 小匙'],['優格（可換美乃滋 1 小匙）','1 大匙']],
    method:[['拍成均勻厚度','用肉槌或刀背將較厚的一端拍薄，整片約 1.5–2 公分厚。'],
      ['冷藏醃漬','抹勻所有調味料，冷藏醃 20–30 分鐘。時間充裕可醃 2–8 小時。'],
      ['烤第一面','氣炸鍋預熱至 180°C，放入雞胸。','8 分鐘'],
      ['翻面續烤','維持 180°C，依厚度調整。用食品溫度計確認最厚處達 74°C，未達就繼續加熱。','5–7 分鐘'],
      ['靜置再切','出鍋後稍等再切片，留住肉汁。','5 分鐘']],
    tip:'優格能讓雞胸更嫩。沒有優格時，用美乃滋替代，兩者擇一即可。'
  },
  matcha: {
    facts:[['水溫','75–80°C'],['熱水','60–70 ml'],['抹茶','2 g']],
    ingredients:[['抹茶粉','2 g'],['熱水','60–70 ml']],
    method:[['準備工具','準備電動奶泡器和細網濾茶器。2 g 抹茶約為 1 茶匙或茶杓 2 杓。'],matchaPrep,
      ['補足熱水','倒入剩下的熱水，總水量為 60–70 ml。'],
      ['斜放打出細泡','發泡頭略低於液面，斜放短打，避免插到杯底。','10–15 秒'],
      ['沉低整理泡面','最後 3–5 秒把發泡頭稍微放低，只攪動茶液，避免捲入更多空氣。'],
      ['靜置消泡','等大泡破掉，表面會更平整、有光澤。','10–20 秒']],
    tip:'入門抹茶想喝得更濃，可改用 2.5 g 粉、60 ml 熱水（75–80°C）。先調膏，打 12 秒，再沉低攪拌 5 秒。',
    fixes:[['大泡太多','發泡頭太靠近表面或打太久。縮短到 10 秒，最後沉低攪拌。'],['像奶泡，沒有光澤','捲入太多空氣，讓泡層薄而細。'],['有顆粒','粉未過篩或起初水太少。過篩後先調成膏。'],['顏色暗、味道苦','水溫太高，降到 75–80°C。'],['泡沫很快消失','可能與粉量或品質有關，試用 2.5 g 粉搭配 60 ml 水。']],
    related:['matcha-latte','改做抹茶拿鐵']
  },
  'matcha-latte': {
    facts:[['水溫','75–80°C'],['熱水','40 ml'],['抹茶','3 g']],
    ingredients:[['抹茶粉','3 g'],['熱水','40 ml'],['牛奶','依喜好']],
    method:[matchaPrep,['打濃抹茶液','加入剩下的熱水，總水量 40 ml。用電動奶泡器打到細緻。'],['倒入牛奶','將濃抹茶液倒入牛奶，依喜好調整濃淡。']],
    tip:'抹茶粉直接加進牛奶容易結塊，先用熱水調勻更容易做出細緻口感。',
    related:['matcha','查看鏡面抹茶與打泡技巧']
  },

  toast: {
    ingredients:[['厚片吐司',1,'片'],['奶油',8,'g']],
    method:[['薄抹奶油','將奶油均勻抹在吐司上，單層放入炸籃。'],
      ['烤第一面','烤至表面微微上色，再翻面。'],['烤第二面','表面金黃即可取出。']],
    tip:'各機型火力不同，第二面提早查看，避免邊緣烤焦。'
  },
  satay: {
    ingredients:[['去骨雞腿排',2,'片'],['沙嗲醬',30,'g'],['醬油',10,'g']],
    method:[['拌醬冷藏','沙嗲醬與醬油拌勻，抹在雞腿排兩面，放入冰箱冷藏醃漬。'],
      ['烤第一面','雞腿排單層放入炸籃，烤完翻面。'],['烤第二面','用食品溫度計確認雞肉最厚處達 74°C，未達溫度就繼續加熱。']],
    tip:'雞腿排厚度會影響熟成時間。份量多時分批烤，讓熱風能均勻流通。'
  },
  burdock: {
    ingredients:[['已裹粉炸熟的牛蒡絲',1,'份']],
    ranges:[['常溫','3–4'],['冷藏','4–5'],['冷凍','7–9']],
    method:[['預熱炸鍋','以 180°C 預熱 2 分鐘。'],['攤平牛蒡絲','單層鋪開，不需再加油。'],
      ['回烤至酥脆','依上表選擇時間，烤到一半搖晃炸籃。冷藏的先烤 4 分鐘再檢查。'],
      ['調整脆度','想再酥一點，可用 190°C 加烤 30–60 秒，留意別烤焦。'],
      ['散熱調味','取出散熱 1 分鐘，再撒白胡椒鹽、七味粉、海苔粉或少許咖哩粉。']],
    tip:'這份回烤配方只適用於已炸熟的牛蒡絲。生牛蒡需要另外處理。'
  }
};
function airTime(item) {
  if (recipeCards[item.id].summary) return recipeCards[item.id].summary;
  return recipeCards[item.id].ranges ? '3–9 分鐘' : timeLabel(item.steps.reduce((sum,s)=>sum+s[1],0));
}
function recipeStep(item, [title,desc,durationText,timers], index) {
  const time = durationText || (item.steps[index-1] && timeLabel(item.steps[index-1][1]));
  const controls = timers ? timers.map(([label, options]) =>
    `<div class="cook-timers" role="group" aria-label="${escape(label)}">
      <span>${escape(label)}</span>
      ${options.map(seconds => timerLink(seconds,{route:'item/'+item.id,step:index},'',timeLabel(seconds))).join('')}
    </div>`).join('') : '';
  return `<li${timers ? ' id="timer-step-'+index+'" tabindex="-1"' : ''}>
    <div class="row spread"><b>${title}</b>${time ? `<strong>${time}</strong>` : ''}</div>${desc}${controls}</li>`;
}
function recipeDetail(item, favorite) {
  const {ingredients,method,tip,ranges,facts,fixes,related,yieldText} = recipeCards[item.id];
  const tea = item.group === 'tea';
  const servings = item.metrics?.[0];
  const ratio = !item.metrics || tea ? 1 : servings / presets.find(p=>p.id===item.id).metrics[0];
  return `<article class="cookbook">
    <div class="row spread"><a class="back" href="#${item.group}">‹ ${categories[item.group][0]}</a>
    <button data-favorite="${item.id}" aria-pressed="${favorite}">${favorite?'★ 已收藏':'☆ 加入收藏'}</button></div>
    <header><small>R &amp; A　 /　${tea?'MATCHA':item.group==='recipes'?'STOVETOP':'AIR FRYER'}</small><h1>${escape(item.name)}</h1>
    <div class="facts">${(facts || [['氣炸溫度',item.metrics[2]+'°C'],['每批'+(ranges?'回烤':'氣炸'),airTime(item)],['份量',yieldText || servings+' 份']]).map(([label,v])=>
      `<div><small>${label}</small><strong>${v}</strong></div>`).join('')}</div></header>
    ${ranges?`<div class="ranges">${ranges.map(([kind,v])=>`<div>${kind}<b>${v} 分鐘</b></div>`).join('')}</div>`:''}
    <div class="columns"><section><h2>食材</h2>${ingredients.map(([name,n,unit])=>
      `<label class="prep"><input type="checkbox"><span>${name}</span><b>${typeof n==='string'?n:fmt.format(n*ratio)+' '+unit}</b></label>`).join('')}</section>
    <section><h2>做法</h2><ol>${method.map((step,i)=>recipeStep(item,step,i)).join('')}</ol></section></div>
    <aside><b>料理筆記</b>${tip}</aside>
    ${fixes?`<details class="panel"><summary>打泡常見問題與修正</summary>${fixes.map(([q,a])=>`<p><b>${q}</b><br>${a}</p>`).join('')}</details>`:''}
    ${related?`<a class="button" href="#item/${related[0]}">${related[1]} →</a>`:''}
    ${!item.steps.length?'':`<details class="panel"><summary>調整份量、溫度與烘烤時間</summary>
    <form data-form="adjust" data-id="${item.id}">${metricInputs(item)}${timingInputs(item)}
    <div class="row"><button class="primary">儲存調整</button><button type="button" data-reset="${item.id}">還原預設</button></div></form></details>`}</article>`;
}
function itemDetail(item) {
  const favorite = state.favorites.includes(item.id);
  if (Object.hasOwn(recipeCards,item.id)) return recipeDetail(item,favorite);
  const units = {tea:['g',item.id==='jinxuan'?'ml':'g','°C'],coffee:['g','g','°C'],air:['份','','°C'],yogurt:['g','g','°C']};
  const metrics = item.metrics ? '<div class="details">' + item.metrics.map((value,i) => item.group === 'air' && i === 1 ? '' :
    '<div class="metric"><small>' + (item.group === 'tea' ? ['茶葉','每泡水量','各泡水溫'][i] : fields[item.group][i].split('（')[0]) + '</small><strong>' + value + ' ' + units[item.group][i] + '</strong></div>').join('') + '</div>' : '';
  const scaler = item.group === 'recipes' ? '<section class="panel"><h2>食材換算</h2>' +
    label('換算份數', number('scale',item.serves,0.1,100000,'any')) + '<div id="ingredients">' + ingredientRows(item,item.serves) + '</div></section>' : '';
  const steps = item.group === 'tea' ? teaPanel(item) : item.steps.length ? '<section class="panel"><h2>計時器</h2>' + timerHint +
    item.steps.map(([name,seconds,desc], index) => {
      const instruction = item.group === 'coffee' ? '注水至 ' + fmt.format(item.metrics[1] * [45/240,0.5,0.75,1][index]) +
        ' g' + (index === 3 ? '，等待滴濾完成' : '') : desc;
      return '<div id="timer-step-'+index+'" class="row step" tabindex="-1"><div><h3>' + escape(name) + '</h3><small>' + escape(instruction) +
        '</small></div>' + stepTime(timeLabel(seconds)) + timerLink(seconds,{route:'item/'+item.id,step:index},name) + '</div>';
    }).join('') + '</section>' : '';
  const custom = state.custom.some(entry => entry.id === item.id);
  const edit = custom ? '<div class="panel row"><a class="button" href="#edit/' + item.group + '/' + item.id +
    '">編輯</a><button class="danger" data-delete="' + item.id + '">刪除</button></div>' :
    '<details class="panel"><summary>調整配方與計時</summary><form data-form="adjust" data-id="' + item.id + '">' +
    metricInputs(item) + timingInputs(item) + '<div class="row"><button class="primary">儲存調整</button><button type="button" data-reset="' +
    item.id + '">還原預設</button></div></form></details>';
  const note = item.group === 'coffee' || item.group === 'fitness' ? '<section class="panel"><h2>' +
    (item.group === 'coffee' ? '風味紀錄' : '訓練紀錄') + '</h2><form data-form="note" data-id="' + item.id + '">' +
    label(item.group === 'coffee' ? '風味與沖煮筆記' : '動作、重量、組數與次數',
      '<textarea name="note" maxlength="2000" required></textarea>') + '<button class="primary">儲存紀錄</button></form></section>' : '';
  return page(item.name,categories[item.group][0],item.group) +
    '<section class="panel">' + metrics + '<div class="row"><button data-favorite="' + item.id + '" aria-pressed="' + favorite + '">' +
    (favorite ? '★ 已收藏' : '☆ 加入收藏') + '</button></div></section>' + scaler +
    (item.notes ? '<section class="panel"><h2>' + (item.group === 'recipes' ? '做法' : '準備方式') + '</h2><p class="notes">' +
      escape(item.notes) + '</p></section>' : '') + steps + note + edit;
}
function ingredientRows(item, serves) {
  return item.ingredients.map(([name,amount,unit]) => '<div class="row spread record"><span>' + escape(name) + '</span><strong>' +
    fmt.format(amount * serves / item.serves) + ' ' + escape(unit) + '</strong></div>').join('');
}
function editor(group, item) {
  const tea = group === 'tea';
  const template = item || (tea ? {...presets.find(p=>p.id==='tianchi'), name:''} : {name:'', serves:2, ingredients:[], notes:'', steps:[]});
  const inputs = tea ? metricInputs(template) + timingInputs(template) :
    '<div class="fields">' + label('基準份數',number('serves',template.serves,0.1,100000,'any')) +
    label('選填計時（秒）',number('seconds',template.steps[0]?.[1] || 0,0)) + '</div>' +
    label('食材（每行填名稱、數量、單位，以逗號分隔）','<textarea name="ingredients" required maxlength="10000" placeholder="麵粉, 200, g">' +
      escape(template.ingredients.map(row => row.join(', ')).join('\n')) + '</textarea>') +
    label('做法','<textarea name="notes" maxlength="10000">' + escape(template.notes) + '</textarea>');
  return page((item ? '編輯' : '新增') + (tea ? '茶葉' : '食譜'), '', item ? 'item/' + item.id : group) +
    '<div class="panel"><form data-form="editor" data-group="' + group + '" data-id="' + (item?.id || '') + '">' +
    label('名稱','<input name="name" required maxlength="80" value="' + attr(template.name) + '">') +
    inputs + '<button class="primary">儲存</button></form></div>';
}
let customTimerSeconds = 60;
function timerPage() {
  const seconds = customTimerSeconds;
  return page('計時器') + '<section class="panel">' + timerHint +
    '<form data-form="timer"><div class="fields timer-fields">' +
    label('小時',number('hours',Math.floor(seconds/3600),0,99)) +
    label('分鐘',number('minutes',Math.floor(seconds/60)%60,0,59)) +
    label('秒',number('seconds',seconds%60,0,59)) +
    '</div><div class="row"><button class="primary">啟動計時器</button></div></form></section>';
}
function historyPage() {
  const date = new Intl.DateTimeFormat('zh-TW',{dateStyle:'medium',timeStyle:'short'});
  return page('紀錄','這部裝置的計時與手動筆記') + '<div class="panel">' + (state.history.length ?
    state.history.map(entry => '<div class="record"><small>' + date.format(entry.at) + '・' +
      ({ios:'已請求開啟捷徑',web:'已開始網頁計時',note:'手動筆記'})[entry.kind] + '</small><h3>' + escape(entry.title) +
      '</h3><p class="notes">' + escape(entry.kind === 'note' ? entry.note : timeLabel(entry.seconds)) + '</p></div>').join('') :
    '<p class="muted">目前沒有紀錄。</p>') + '</div>';
}
function settings() {
  return page('設定','','home') +
    '<section class="panel"><h2>iPhone 計時器</h2><p>使用已設定的 Life Lab Timer 捷徑。' +
    '捷徑收到秒數後啟動「時鐘」計時器，執行結束即開回 Life Lab。</p>' +
    '<div class="row">'+timerLink(10,{route:'settings'},'','測試 10 秒')+'</div></section>' +
    '<section class="panel"><h2>備份與共享</h2><p>私人食譜、收藏和紀錄儲存在這部裝置。完整備份會包含這些資料，請自行保管。</p>' +
    '<div class="row"><button data-export="backup">匯出完整備份</button><button data-export="recipes">匯出私人食譜</button></div>' +
    '<form data-form="import">' + label('匯入 JSON 檔案','<input type="file" name="file" accept=".json,application/json" required>') +
    '<p class="muted">分享食譜會新增或更新同一份食譜。完整備份還原會取代目前資料，並先請你確認。</p><button>讀取並匯入</button></form></section>';
}
function render() {
  const [route='home', key, itemId] = (location.hash.slice(1) || 'home').split('/');
  const item = route === 'item' ? get(key) : itemId ? get(itemId) : null;
  const pages = {home,timer:timerPage,favorites:() => page('收藏') + itemList(all().filter(entry =>
    state.favorites.includes(entry.id)), '從任一茶葉、配方或食譜頁面加入收藏。'),history:historyPage,settings};
  if (Object.hasOwn(pages,route)) screen.innerHTML = pages[route]();
  else if (Object.hasOwn(categories,route)) screen.innerHTML = category(route);
  else if (route === 'item' && item) screen.innerHTML = itemDetail(item);
  else if (route === 'edit' && ['recipes','tea'].includes(key) &&
      (!itemId || (item?.group === key && state.custom.some(entry => entry.id === itemId)))) screen.innerHTML = editor(key,item);
  else screen.innerHTML = page('找不到頁面','','home');
  const air = route === 'air' || item?.group === 'air';
  const second = document.querySelector('#nav a:nth-child(2)');
  second.href = air ? '#air' : '#timer';
  second.innerHTML = air ? '<span aria-hidden="true">▤</span>氣炸料理' : '<span aria-hidden="true">◷</span>啟動計時器';
  const selected = air ? 'air' : Object.hasOwn(categories,route) || ['item','edit'].includes(route) ? 'home' : route;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + selected) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  renderedDay = localDay();
}
function historyEntry(data) {
  return [{at:Date.now(),note:'',...data},...state.history].slice(0,1000);
}
let renderedDay;
function exportData(kind) {
  const data = kind === 'recipes' ? {type:'life-lab-recipes',version:1,recipes:state.custom.filter(item => item.group === 'recipes')} :
    state;
  const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'life-lab-' + kind + '-' + new Date().toISOString().slice(0,10) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),10000);
}
async function importData(file) {
  try {
    if (!file?.size || file.size > 5_000_000) throw new Error();
    const data = JSON.parse(await file.text());
    if (data?.type === 'life-lab-recipes') {
      if (data.version !== 1 || !Array.isArray(data.recipes) || !data.recipes.every(entry => entry?.group === 'recipes') ||
          !validate({...defaults(),custom:data.recipes})) throw new Error();
      const incoming = new Map(data.recipes.map(item => [item.id,item]));
      if (state.custom.some(item => item.group !== 'recipes' && incoming.has(item.id))) throw new Error();
      const updated = state.custom.map(item => incoming.get(item.id) || item);
      const existing = new Set(state.custom.map(item => item.id));
      if (save({...state,custom:[...updated,...data.recipes.filter(item => !existing.has(item.id))]})) notify('食譜已匯入。');
    } else {
      if (!validate(data)) throw new Error();
      if (confirm('以備份內容取代這部裝置的食譜、收藏、紀錄與設定？') && save(migrateData(data))) notify('備份已還原。');
    }
  } catch {
    notify('無法匯入。請選擇有效的 Life Lab JSON 檔案（5 MB 以下）。');
  }
}
screen.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if ('teaReset' in data) {
    if (confirm('重新泡一壺？將清除今天這款茶的完成紀錄。') &&
        teaSave(data.teaReset,{day:localDay(),done:[]})) render();
    return;
  }
  if ('teaCheck' in data) {
    const item = get(data.teaId), index = Number(data.teaCheck);
    if (item?.group !== 'tea' || !Number.isInteger(index) || !item.steps[index]) return;
    const progress = teaProgress(item.id);
    const done = progress.done.includes(index) ? progress.done.filter(n => n !== index) : [...progress.done,index];
    if (teaSave(item.id,{...progress,done})) {
      render();
      screen.querySelector('[data-tea-check="'+index+'"]')?.focus({preventScroll:true});
    }
    return;
  }
  if (data.export) return exportData(data.export);
  let next;
  if (data.favorite) {
    const favorites = state.favorites.includes(data.favorite) ? state.favorites.filter(key => key !== data.favorite) : [...state.favorites,data.favorite];
    next = {...state,favorites};
  }
  if (data.reset) {
    const overrides = {...state.overrides};
    delete overrides[data.reset];
    next = {...state,overrides};
  }
  if (data.delete) {
    const item = get(data.delete);
    if (item && confirm('刪除「' + item.name + '」？') && save({...state,
      custom:state.custom.filter(entry => entry.id !== item.id),
      favorites:state.favorites.filter(key => key !== item.id)})) location.hash = item.group;
    return;
  }
  if (next && save(next)) {
    render();
    if (data.favorite) screen.querySelector('[data-favorite]')?.focus();
  }
});
screen.addEventListener('input', event => {
  if (event.target.name !== 'scale') return;
  const item = get(location.hash.split('/')[1]);
  document.querySelector('#ingredients').innerHTML = event.target.validity.valid ?
    ingredientRows(item,event.target.valueAsNumber) : '<p class="muted">請輸入有效的份數。</p>';
});
screen.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const read = name => String(data.get(name) ?? '').trim();
  const kind = form.dataset.form;
  const item = get(form.dataset.id);
  if (kind === 'timer') {
    const seconds = 3600 * Number(read('hours')) + 60 * Number(read('minutes')) + Number(read('seconds'));
    if (!duration(seconds)) return notify('請設定至少 1 秒。');
    customTimerSeconds = seconds;
    location.href = shortcutURL(seconds,{route:'timer',custom:true});
    return;
  }
  if (kind === 'import') {
    await importData(data.get('file'));
    return;
  }
  let next;
  if (kind === 'note' && item && read('note')) next = {...state,history:historyEntry({kind:'note',title:item.name,note:read('note')})};
  const readMetrics = template => template.metrics?.map((value,i) => data.has('metric'+i) ? Number(read('metric'+i)) : value);
  const readSteps = template => template.steps.map(([name, ,desc],i) => [name,Number(read('step'+i)),desc]);
  if (kind === 'adjust' && item) next = {...state,overrides:{...state.overrides,
    [item.id]:{...(item.metrics ? {metrics:readMetrics(item)} : {}),steps:readSteps(item)}}};
  if (kind === 'editor') {
    const group = form.dataset.group;
    if (!read('name')) return notify('請輸入名稱。');
    const edited = {id:item?.id || id(),group,name:read('name')};
    if (group === 'tea') {
      edited.metrics = readMetrics(item || presets.find(p=>p.id==='tianchi'));
      edited.steps = readSteps(item || presets.find(p=>p.id==='tianchi'));
    } else {
      edited.serves = Number(read('serves'));
      edited.notes = read('notes');
      edited.ingredients = read('ingredients').split(/\r?\n/).filter(line => line.trim()).map(line => {
        const parts = line.split(/[,，]/).map(value => value.trim());
        return parts.length === 3 && parts[0] && parts[2] ? [parts[0],Number(parts[1]),parts[2]] : [];
      });
      edited.steps = Number(read('seconds')) ? [['自訂計時',Number(read('seconds')),'']] : [];
    }
    next = {...state,custom:item ? state.custom.map(entry => entry.id === item.id ? edited : entry) : [...state.custom,edited]};
    if (!validate(next)) return notify('食材請依「名稱、正數數量、單位」格式填寫。');
    if (save(next)) {
      location.hash = 'item/' + edited.id;
      notify('已儲存。');
    }
    return;
  }
  if (next && validate(next) && save(next)) {
    if (kind === 'note') form.reset();
    if (kind === 'adjust') render();
    notify('已儲存。');
  }
});
window.addEventListener('hashchange',() => { render(); window.scrollTo(0,0); });
window.addEventListener('storage',event => {
  if (event.key !== storageKey || !event.newValue) return;
  try {
    const data = JSON.parse(event.newValue);
    if (validate(data)) { state = migrateData(data); render(); }
  } catch {}
});
function readTimerReturn() {
  const url = new URL(location.href);
  const outcome = url.searchParams.get('timer-return');
  if (!['success','cancel','error'].includes(outcome)) return null;
  const route = url.searchParams.get('timer-page');
  const step = url.searchParams.get('timer-step');
  const seconds = Number(url.searchParams.get('timer-seconds'));
  if (route === 'timer' && duration(seconds)) customTimerSeconds = seconds;
  if (route === 'timer' || route === 'settings' || /^item\/[a-z0-9-]+$/.test(route ?? '')) url.hash = route;
  for (const param of ['timer-return','timer-page','timer-step','timer-seconds','result','errorMessage']) {
    url.searchParams.delete(param);
  }
  history.replaceState(history.state,'',url);
  return {outcome,step,route};
}
function restoreTimerView() {
  const returned = readTimerReturn();
  if (!returned) return false;
  if (returned.outcome === 'success' && /^item\/[a-z0-9-]+$/.test(returned.route) && /^[0-6]$/.test(returned.step)) {
    const tea = get(returned.route.slice(5));
    if (tea?.group === 'tea' && tea.steps[Number(returned.step)]) {
      const progress = teaProgress(tea.id);
      const index = Number(returned.step);
      if (!progress.done.includes(index)) teaSave(tea.id,{...progress,done:[...progress.done,index]});
    }
  }
  render();
  if (/^\d{1,2}$/.test(returned.step ?? '')) {
    const row = document.getElementById('timer-step-'+returned.step);
    if (row) {
      row.scrollIntoView({block:'center'});
      (row.querySelector('[data-tea-check]') || row).focus({preventScroll:true});
    }
  }
  if (returned.outcome === 'cancel') notify('已取消捷徑。');
  if (returned.outcome === 'error') notify('捷徑未完成。請確認 Life Lab Timer 後重試。');
  return true;
}
function refreshTeaDay() {
  if (!document.hidden && renderedDay !== localDay() &&
      location.hash.startsWith('#item/') && get(location.hash.split('/')[1])?.group === 'tea') render();
}
document.addEventListener('visibilitychange',refreshTeaDay);
setInterval(refreshTeaDay,60000);
if (!restoreTimerView()) render();
if (startupWarning) notify(startupWarning);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update().catch(()=>{})).catch(() => notify('離線快取尚未就緒，下次連線時請重新開啟。'));
}
