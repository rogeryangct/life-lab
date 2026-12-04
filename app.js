'use strict';

const categories = {
  tea: ['品茶時光', '七泡計時・茶葉管理', '♨', '#e5eadb'],
  coffee: ['手沖咖啡', '分段注水・風味紀錄', '☕︎', '#eee1d1'],
  air: ['氣炸料理', '食譜・翻面提醒', '♧', '#f3dfce'],
  yogurt: ['自製優格', '配方・發酵時間', '♢', '#f1e7ce'],
  recipes: ['私人食譜', '食材比例・收藏', '▤', '#e9e3d9'],
  fitness: ['健身訓練', '組間休息・運動紀錄', '↟', '#dce8de']
};
const teaSteps = times => times.map((seconds, index) => ['第' + '一二三四五六七'[index] + '泡', seconds, '計時結束後出湯']);
const presets = [
  {id:'tianchi', group:'tea', name:'天池高山茶', metrics:[6,150,95], steps:teaSteps([45,45,60,75,90,120,150])},
  {id:'oolong', group:'tea', name:'阿里山烏龍', metrics:[6,150,92], steps:teaSteps([40,45,55,70,90,110,140])},
  {id:'hongyu', group:'tea', name:'台茶 18 號紅玉', metrics:[5,150,90], steps:teaSteps([35,40,50,60,75,90,120])},
  {id:'pour', group:'coffee', name:'V60 日常手沖', metrics:[15,240,92], steps:[
    ['悶蒸',35,'注水至 45 g'],
    ['第二段',35,'注水至 120 g'],
    ['第三段',35,'注水至 180 g'],
    ['最後一段',55,'注水至 240 g，等待滴濾完成']
  ]},
  {id:'toast', group:'air', name:'氣炸厚片吐司', metrics:[1,0,180], notes:'厚片吐司 1 片，奶油 8 g。薄抹奶油，單層放入炸籃。時間依機型調整。', steps:[['第一面',180,'響鈴後翻面'],['第二面',120,'觀察上色情況，金黃即可取出']]},
  {id:'satay', group:'air', name:'沙嗲雞腿排', metrics:[2,0,190], notes:'去骨雞腿排 2 片、沙嗲醬 30 g、醬油 10 g。冷藏醃漬後單層放入炸籃，時間依雞肉厚度及機型調整。',steps:[['第一面',480,'響鈴後翻面'],['第二面',480,'響鈴後確認中心溫度達 74 °C']]},
  {id:'yogurt', group:'yogurt', name:'原味優格', metrics:[1000,50,42], notes:'使用已殺菌的鮮奶與含活菌的原味優格，依優格機或菌種說明操作。發酵完成後冷藏。',steps:[['發酵',28800,'維持設定溫度，完成後冷藏']]},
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
const appleMobile=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||/iPhone|iPad|iPod/.test(navigator.platform||'')||(/Macintosh|MacIntel/.test(navigator.userAgent+' '+(navigator.platform||''))&&navigator.maxTouchPoints>1);
const defaults = () => ({
  version:1, mode:appleMobile()?'ios':'web', timerModeVersion:3,
  custom:[], favorites:[], history:[], overrides:{}, timer:null, teaProgress:{}
});
function migrateMode(data){
  const {teaMode,...unified}=data;
  return {...unified,timerModeVersion:3,mode:appleMobile()?'ios':unified.mode,
    timer:appleMobile()&&unified.timer&&!unified.timer.native?null:unified.timer};
}
const nativeMode=()=>appleMobile()||state.mode==='ios';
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
    if (parsed.timer && (!object(parsed.timer) || !Number.isFinite(parsed.timer.end) || typeof parsed.timer.title !== 'string')) parsed.timer = null;
    state = migrateMode(parsed);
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
const shortcutURL = seconds => 'shortcuts://run-shortcut?name=' + encodeURIComponent('Life Lab Timer') + '&input=text&text=' + encodeURIComponent(seconds);
function timerControl(seconds,attrs,message,disabled=false){
  if(disabled)return '<button class="primary" type="button" disabled>'+escape(message)+'</button>';
  return nativeMode()?
    '<a class="button primary" style="display:inline-flex;align-items:center;justify-content:center" data-native-timer="1" '+attrs+' href="'+attr(shortcutURL(seconds))+'">'+escape(message)+'</a>':
    '<button class="primary" type="button" '+attrs+'>'+escape(message)+'</button>';
}
const start=(seconds,title,message)=>timerControl(seconds,'data-start="'+seconds+'" data-title="'+attr(title)+'"',message||(nativeMode()?'iPhone 計時 ':'開始 ')+timeLabel(seconds));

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
    '</h3><p>' + categories[item.group][0] + '</p></a>').join('') + '</div>' : '<div class="panel muted">' + empty + '</div>';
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
    label(fields[item.group][i], number('metric'+i, value, 0.1, 100000, 'any'))).join('') + '</div>';
}
function timingInputs(item) {
  return '<div class="fields">' + item.steps.map(([title, seconds],i) =>
    label(title + '（秒）', number('step'+i, seconds))).join('') + '</div>';
}
function teaProgress(itemId){
  const s=state.teaProgress?.[itemId],day=localDay();
  const clean=v=>Array.isArray(v)?[...new Set(v.filter(n=>Number.isInteger(n)&&n>=0&&n<7))]:[];
  return s?.day===day?{day,done:clean(s.done),ready:clean(s.ready),hide:s.hide!==false}:{day,done:[],ready:[],hide:true};
}
function teaSave(itemId,p,extra={}){return save({...state,...extra,teaProgress:{...state.teaProgress,[itemId]:p}});}
function teaPanel(item){
  const p=teaProgress(item.id),n=p.done.length,active=state.timer?.itemId===item.id&&state.timer?.teaDay===p.day,native=nativeMode();
  return '<section class="panel"><div class="row spread"><h2>七泡計時</h2><small>V2.2</small></div>'+
    '<div class="row spread"><strong>今日已完成 '+n+' / 7</strong><strong>剩餘 '+(7-n)+' 泡</strong></div>'+
    '<progress max="7" value="'+n+'" aria-label="沖泡進度" style="width:100%;accent-color:#42664a"></progress>'+
    '<div class="row spread"><button data-tea-hide="'+attr(item.id)+'">'+(p.hide?'顯示已完成':'隱藏已完成')+'</button><button data-tea-reset="'+attr(item.id)+'">重新泡一壺</button></div>'+
    '<div class="row spread"><small>全站計時：'+(native?'iPhone 原生時鐘（捷徑）':'網頁計時')+'</small>'+
    (appleMobile()?'<strong>原生模式固定啟用</strong>':'<button data-global-mode="'+(native?'web':'ios')+'">'+(native?'全站改用網頁':'全站改用捷徑')+'</button>')+'</div>'+
    (active?timerDisplay():'')+
    (n===7?'<p style="font-weight:700">✓ 今日七泡全部完成！</p>':'')+
    item.steps.map(([name,seconds,desc],i)=>{
      const done=p.done.includes(i),ready=p.ready.includes(i),running=active&&state.timer.stepIndex===i;
      if(done&&p.hide)return '';
      return '<div class="row step"><div style="min-width:100px"><h3'+(done?' style="text-decoration:line-through"':'')+'>'+escape(name)+'</h3><small>'+escape(ready&&!done?'時間到，請出湯後打勾':desc)+' · '+timeLabel(seconds)+'</small></div>'+
        (done?'':timerControl(seconds,'data-tea-start="'+i+'" data-tea-id="'+attr(item.id)+'"',native?(running?'重新呼叫 iPhone':'iPhone 原生計時'):(running?'計時中':ready?'再計時':'開始'),running&&!native))+
        '<button data-tea-check="'+i+'" data-tea-id="'+attr(item.id)+'" aria-pressed="'+done+'" aria-label="'+escape(name+(done?'取消完成':'確認完成'))+'">'+(done?'✓ 已完成':'○ 完成')+'</button></div>';
    }).join('')+'<small>出湯後點「完成」。隔天自動恢復七泡。iPhone 模式僅由原生時鐘響鈴。</small></section>';
}
function itemDetail(item) {
  const favorite = state.favorites.includes(item.id);
  const units = {tea:['g','g','°C'],coffee:['g','g','°C'],air:['份','','°C'],yogurt:['g','g','°C']};
  const metrics = item.metrics ? '<div class="details">' + item.metrics.map((value,i) => item.group === 'air' && i === 1 ? '' :
    '<div class="metric"><small>' + fields[item.group][i].split('（')[0] + '</small><strong>' + value + ' ' + units[item.group][i] + '</strong></div>').join('') + '</div>' : '';
  const scaler = item.group === 'recipes' ? '<section class="panel"><h2>食材換算</h2>' +
    label('換算份數', number('scale',item.serves,0.1,100000,'any')) + '<div id="ingredients">' + ingredientRows(item,item.serves) + '</div></section>' : '';
  const steps = item.group === 'tea' ? teaPanel(item) : item.steps.length ? '<section class="panel"><h2>' + (item.group === 'tea' ? '七泡計時' : '分段計時') + '</h2>' +
    '<p class="muted">' + (nativeMode() ? '使用 Life Lab Timer 捷徑，由 iPhone 原生響鈴。每個步驟由你開始。' : '使用前景網頁計時。每個步驟由你開始。') + '</p>' + (state.timer?.itemId===item.id?timerDisplay():'') +
    item.steps.map(([name,seconds,desc], index) => {
      const instruction = item.group === 'coffee' ? '注水至 ' + fmt.format(item.metrics[1] * [45/240,0.5,0.75,1][index]) +
        ' g' + (index === 3 ? '，等待滴濾完成' : '') : desc;
      return '<div class="row step"><div><h3>' + escape(name) + '</h3><small>' + escape(instruction) +
        '</small></div>' + start(seconds, item.name + '・' + name) + '</div>';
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
  const template = item || (tea ? {...presets[0], name:''} : {name:'', serves:2, ingredients:[], notes:'', steps:[]});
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
function timerDisplay(){
  const t=state.timer;
  return '<div class="metric" style="text-align:center"><strong>'+escape(t.title)+'</strong><div class="count" id="clock">00:00</div><small>'+(t.native?'已請求啟動 Life Lab Timer；以下為網頁預計剩餘時間，不代表已確認原生啟動。若未啟動可再次按 iPhone 原生計時。':'倒數中，請保持畫面開啟。')+'</small><button data-stop>'+ (t.native?'清除網頁顯示（不取消原生計時）':'停止計時')+'</button></div>';
}
function timerPage() {
  return page('計時', nativeMode() ? '預設交給 iPhone 系統計時器' : '網頁前景計時，請保持頁面開啟') +
    '<section class="panel"><p id="clock-label">' + escape(state.timer?.title || (nativeMode()?'iPhone 捷徑計時':'網頁計時器')) +
    '</p><div class="count" id="clock">00:00</div>' + (state.timer ? '<button data-stop type="button">'+(state.timer.native?'清除網頁顯示（不取消原生計時）':'停止網頁計時')+'</button>' : '') +
    '<form data-form="timer"><div class="fields">' + label('小時',number('hours',0,0,99)) +
    label('分鐘',number('minutes',1,0,59)) + label('秒',number('seconds',0,0,59)) +
    '</div><button class="primary">開始計時</button></form></section>' +
    '<div class="panel"><div class="row">' + [30,60,90,300].map(seconds => start(seconds,'自訂計時',timeLabel(seconds))).join('') + '</div></div>' +
    '<a class="button" href="#settings">設定計時方式</a>';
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
  return page('設定','計時方式與本機資料','home') +
    '<section class="panel"><h2>全站計時方式 · V2.2</h2><p>泡茶、咖啡、氣炸、優格、健身、私人食譜及自訂計時使用同一個設定。</p>' +
    (appleMobile()?'<strong>iPhone 原生計時固定啟用</strong><p>使用已安裝的 Life Lab Timer，不會自動切換成網頁計時。</p>':
    '<form data-form="mode">'+label('預設計時器','<select name="mode"><option value="ios"'+(nativeMode()?' selected':'')+
    '>iPhone 系統計時（捷徑）</option><option value="web"'+(nativeMode()?'':' selected')+
    '>網頁前景計時</option></select>')+'<button class="primary">儲存設定</button></form>')+'</section>'+
    '<section class="panel"><h2>iPhone 安裝</h2><ol><li>用 Safari 開啟已部署的網址，從分享選單加入主畫面，開啟「作為網頁 App 打開」（如有此選項）。</li>' +
    '<li>在捷徑 App 新增捷徑，命名為 <strong>Life Lab Timer</strong>。</li>' +
    '<li>加入「從輸入取得數字」，選擇「捷徑輸入」作為來源。若編輯器未顯示「捷徑輸入」，先啟用捷徑的分享表單，並將接受類型設成文字。</li>' +
    '<li>加入時鐘的「啟動計時器」，將時間欄位設為前一步的數字變數，單位選「秒」。</li>' +
    '<li>用下方按鈕傳送 10 秒。依 iOS 顯示允許開啟，確認時鐘顯示倒數後鎖屏，測試響鈴。</li></ol>' +
    '<a class="button" href="' + shortcutURL(10) + '">測試 iPhone 捷徑（10 秒）</a>' +
    '<a href="https://support.apple.com/zh-tw/guide/shortcuts/apd624386f42/ios" target="_blank" rel="noopener">Apple 捷徑 URL 說明</a></section>' +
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
  const selected = Object.hasOwn(categories,route) || ['item','edit'].includes(route) ? 'home' : route;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + selected) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  updateClock();
}
function historyEntry(data) {
  return [{at:Date.now(),note:'',...data},...state.history].slice(0,1000);
}
let audio,wakeLock;
async function keepAwake(){try{if(navigator.wakeLock&&!document.hidden&&state.timer&&!state.timer.native&&!wakeLock){const l=await navigator.wakeLock.request('screen');if(!state.timer||state.timer.native){await l.release();return;}wakeLock=l;l.addEventListener('release',()=>{if(wakeLock===l)wakeLock=null;});}}catch{}}
function releaseAwake(){if(wakeLock){const l=wakeLock;wakeLock=null;l.release().catch(()=>{});}}
function prepareAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio) { audio ||= new Audio(); audio.resume().catch(() => {}); }
  } catch {}
}
function ring() {
  if (audio?.state === 'running') {
    for (let i=0;i<3;i++) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const time = audio.currentTime + i * 0.32;
      oscillator.frequency.value = 740;
      gain.gain.setValueAtTime(0.12,time);
      gain.gain.exponentialRampToValueAtTime(0.001,time+0.22);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(time);
      oscillator.stop(time+0.24);
    }
  }
}
let lastDay=localDay();
function updateClock() {
  const day=localDay();
  if(day!==lastDay){lastDay=day;if(state.timer?.teaDay&&state.timer.teaDay!==day){if(!save({...state,timer:null}))state={...state,timer:null};releaseAwake();}if(location.hash.startsWith('#item/')&&get(location.hash.split('/')[1])?.group==='tea')render();}
  const remaining = state.timer ? Math.max(0,Math.ceil((state.timer.end-Date.now())/1000)) : 0;
  const clock = document.querySelector('#clock');
  if (clock) {
    const parts = [Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60];
    clock.textContent = (parts[0] ? parts : parts.slice(1)).map(value => String(value).padStart(2,'0')).join(':');
  }
  if (state.timer && remaining === 0) {
    const t=state.timer,title=t.title;
    let next={...state,timer:null};
    if(t.itemId&&t.teaDay===localDay()&&Number.isInteger(t.stepIndex)){
      const p=teaProgress(t.itemId);if(!p.done.includes(t.stepIndex))p.ready=[...new Set([...p.ready,t.stepIndex])];
      next={...next,teaProgress:{...state.teaProgress,[t.itemId]:p}};
    }
    if(!save(next))state=next;releaseAwake();if(!t.native&&!nativeMode())ring();
    if(location.hash==='#timer'||location.hash==='#item/'+t.itemId)render();
    notify(title+(t.native?'・預計時間到（請以原生時鐘為準）':'・時間到')+(t.teaDay?'，出湯後請打勾':''));
  }
}
function launchTea(item,i,direct=false){
  if(item?.group!=='tea'||!Number.isInteger(i)||!item.steps[i])return false;
  const p=teaProgress(item.id);if(p.done.includes(i))return false;
  const [name,seconds]=item.steps[i];
  return launch(seconds,item.name+'・'+name,{itemId:item.id,stepIndex:i,teaDay:p.day},direct);
}
function launch(seconds,title,meta={},direct=false){
  if(!duration(seconds)){notify('請輸入 1 秒至 99 小時 59 分 59 秒。');return false;}
  const native=nativeMode();
  if(!native){
    updateClock();
    if(state.timer&&!confirm('要換成新的網頁計時嗎？'))return false;
  }
  const route=location.hash;
  if(!meta.itemId&&route.startsWith('#item/')){
    const item=get(route.split('/')[1]);if(item)meta={...meta,itemId:item.id};
  }
  releaseAwake();
  if(!native)prepareAudio();
  const timer={title,end:Date.now()+seconds*1000,native,...meta};
  const extra={timer,history:historyEntry({title,seconds,kind:native?'ios':'web'})};
  let ok;
  if(meta.teaDay){const p=teaProgress(meta.itemId);p.ready=p.ready.filter(n=>n!==meta.stepIndex);ok=teaSave(meta.itemId,p,extra);}
  else ok=save({...state,...extra});
  if(native){
    // Native links use their actual href within the user's click, without DOM replacement or delayed navigation.
    // Form submissions use the same URL synchronously.
    if(!direct)location.href=shortcutURL(seconds);
    if(ok)setTimeout(render,0);
    return true; // Storage failure must not prevent the original native shortcut from opening.
  }
  if(!ok)return false;
  render();keepAwake();return true;
}
function exportData(kind) {
  const data = kind === 'recipes' ? {type:'life-lab-recipes',version:1,recipes:state.custom.filter(item => item.group === 'recipes')} :
    {...state,timer:null};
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
      if (confirm('以備份內容取代這部裝置的食譜、收藏、紀錄與設定？') && save({...migrateMode(data),timer:null})) notify('備份已還原。');
    }
  } catch {
    notify('無法匯入。請選擇有效的 Life Lab JSON 檔案（5 MB 以下）。');
  }
}
screen.addEventListener('click', event => {
  const button = event.target.closest('button,a[data-native-timer]');
  if (!button) return;
  const data = button.dataset,direct=button.tagName==='A'&&data.nativeTimer==='1';
  if('teaStart' in data){if(!launchTea(get(data.teaId),Number(data.teaStart),direct))event.preventDefault();return;}
  if('globalMode' in data){if(!appleMobile()&&['ios','web'].includes(data.globalMode)&&save({...state,mode:data.globalMode,timerModeVersion:3}))render();return;}
  if('teaHide' in data){const p=teaProgress(data.teaHide);p.hide=!p.hide;if(teaSave(data.teaHide,p))render();return;}
  if('teaReset' in data){
    if(!confirm('重新泡一壺？將清除今天這款茶的完成紀錄。'))return;
    const active=state.timer?.itemId===data.teaReset;
    if(active&&state.timer.native&&!confirm('原生計時需另外到時鐘停止。繼續？'))return;
    if(teaSave(data.teaReset,{day:localDay(),done:[],ready:[],hide:true},active?{timer:null}:{})){if(active)releaseAwake();render();}return;
  }
  if('teaCheck' in data){
    const item=get(data.teaId),i=Number(data.teaCheck);if(item?.group!=='tea'||!Number.isInteger(i)||!item.steps[i])return;
    const p=teaProgress(item.id),was=p.done.includes(i);p.done=was?p.done.filter(n=>n!==i):[...p.done,i];p.ready=p.ready.filter(n=>n!==i);
    const active=!was&&state.timer?.itemId===item.id&&state.timer?.stepIndex===i;
    if(active&&state.timer.native&&!confirm('原生計時需另外到時鐘停止。仍標記完成？'))return;
    if(teaSave(item.id,p,active?{timer:null}:{})){if(active)releaseAwake();render();}return;
  }
  if ('start' in data){if(!launch(Number(data.start),data.title,{},direct))event.preventDefault();return;}
  if (data.export) return exportData(data.export);
  let next;
  if ('stop' in data) {if(state.timer?.native&&!confirm('只停止網頁倒數，原生計時仍需到時鐘停止。繼續？'))return;next={...state,timer:null};releaseAwake();}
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
  if (kind === 'timer') return launch(3600*Number(read('hours')) + 60*Number(read('minutes')) + Number(read('seconds')), '自訂計時');
  if (kind === 'import') {
    await importData(data.get('file'));
    return;
  }
  let next;
  if (kind === 'mode') next = {...state,mode:appleMobile()?'ios':read('mode'),timerModeVersion:3};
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
      edited.metrics = readMetrics(item || presets[0]);
      edited.steps = readSteps(item || presets[0]);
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
    if (validate(data)) { state = migrateMode(data); render(); }
  } catch {}
});
document.addEventListener('visibilitychange',()=>{updateClock();if(!document.hidden){keepAwake();if(nativeMode()&&state.timer?.native)render();}});
setInterval(updateClock,250);
render();
if (startupWarning) notify(startupWarning);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update().catch(()=>{})).catch(() => notify('離線快取尚未就緒，下次連線時請重新開啟。'));
}
