"use strict";
const $ = (id) => document.getElementById(id);
const icons = {
  calendar: "M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4 M8 14h1 M14 14h1 M8 17h1",
  home: "M3 10l9-7 9 7v11H3z M9 21v-7h6v7",
  book: "M4 5a2 2 0 012-2h14v18H6a2 2 0 010-4h14 M4 5v14 M9 8h7 M9 12h4",
  chart: "M3 3v18h18M7 15l4-5 4 2 6-7",
  task: "M9 5H5a2 2 0 00-2 2v13h18V7a2 2 0 00-2-2h-4M9 3h6v4H9z M8 13l3 3 5-5",
  file: "M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h6",
  water: "M12 2C8 8 5 11 5 15a7 7 0 0014 0c0-4-3-7-7-13 M9 15q0 2 2 3",
  sleep: "M21 14A9 9 0 0110 3a9 9 0 1011 11Z",
  exercise: "M2 12h5l3-8 4 16 3-8h5",
  weight:
    "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M7 9q5-5 10 0l-2 3H9z M12 11l2-3",
  family:
    "M16 21v-2q0-5-7-5t-7 5v2 M9 3a4 4 0 100 8 4 4 0 000-8 M16 4q6 3 0 7 M18 15q4 0 4 6",
  files: "M3 4h18v5H3z M5 9v11h14V9 M10 13h4",
  refresh: "M20 5v6h-6 M20 11A8 8 0 104 14Q6 21 13 20q5 0 7-5",
  down: "M6 9l6 6 6-6",
  check: "M5 12l5 5L20 7",
  plus: "M12 4v16M4 12h16",
  close: "M6 6l12 12M6 18L18 6",
};
const icon = (k) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  icons[k] +
  '"/></svg>';
const pages = {
  home: "健康概览",
  book: "健康日记",
  chart: "指标趋势",
  task: "健康待办",
  calendar: "健康日历",
  file: "就诊摘要",
};
const metrics = {
  water: ["饮水", "mL", "blue"],
  sleep: ["睡眠", "小时", "purple"],
  exercise: ["运动", "分钟", "gold"],
  weight: ["体重", "kg", ""],
  high: ["收缩压", "mmHg"],
  low: ["舒张压", "mmHg"],
  pulse: ["静息心率", "次/分"],
  glucose: ["空腹血糖", "mmol/L"],
  temperature: ["体温", "℃"],
  screen: ["屏幕时间", "小时"],
  jump: ["助跑摸高", "cm"],
  protein: ["蛋白质", "g"],
};
const categories = [
  "日常健康",
  "饮食营养",
  "疾病症状",
  "用药",
  "检查报告",
  "运动睡眠",
];
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const options = (obj, selected) =>
  Object.entries(obj)
    .map(
      ([k, v]) =>
        `<option value="${esc(k)}" ${k === String(selected) ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("");
const choices = (a) => Object.fromEntries(a.map((s) => [s, s]));
const btn = (a, label, id = "", cls = "link") =>
  `<button type="button" class="${cls}" data-a="${a}" data-id="${esc(id)}">${label}</button>`;
const tabs = (a, obj, active) =>
  '<div class="tabs">' +
  Object.entries(obj)
    .map(([k, v]) => btn(a, v, k, k === active ? "on" : ""))
    .join("") +
  "</div>";
const badge = (k, color = "") =>
  `<span class="badge ${color}">${icon(k)}</span>`;
const empty = (k, label, extra = "") =>
  `<div class="empty">${badge(k)}${label}${extra}</div>`;
const avatar = (id) =>
  '<span class="avatar">' + esc(Array.from(db.members[id])[0]) + "</span>";
const pending = (r) => r.kind === "问题" && !r.answer;
function iso(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
let selected = iso();
let db,
  mid = "self",
  page = "home",
  filter = "全部",
  cat = "",
  query = "",
  metric = "water",
  period = "7",
  scope = "30",
  taskFilter = "未完成",
  busy = false,
  timer;
const mine = (g) =>
  (db[g] || [])
    .filter((r) => r.member === mid)
    .sort((a, b) => b.date.localeCompare(a.date));
const tasks = () =>
  mine("tasks").sort(
    (a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date),
  );
const daily = (day) => mine("days").find((r) => r.date === day)?.values || {};
function note(msg) {
  clearTimeout(timer);
  $("notice").textContent = msg;
  timer = setTimeout(() => ($("notice").textContent = ""), 3200);
}
// This adapter is included only in the static Pages build.
const vault = (() => {
  const limits = {"water": 50000, "sleep": 24, "exercise": 1440, "weight": 1000, "pulse": 500, "high": 500, "low": 500, "glucose": 200, "screen": 24, "jump": 600, "temperature": 60, "protein": 2000};
  const insist = (ok, msg="数据格式无效，请检查备份内容") => {
    if(!ok) throw Error(msg);
  };
  const validId = k => typeof k==="string" && /^[0-9a-f]{32}$/.test(k);
  const text = v => typeof v==="string" && !!v.trim();
  function validateValues(obj){
    insist(obj && typeof obj==="object" && !Array.isArray(obj) && Object.keys(obj).length,"请至少填写一项指标");
    for(const [k,v] of Object.entries(obj)) {
      insist(Object.hasOwn(limits,k) && Number.isFinite(v) && v>=0 && v<=limits[k],"请核对数值和单位");
    }
    insist(("high" in obj)===("low" in obj),"请同时填写收缩压和舒张压");
  }
  function validate(d) {
    insist(d&&Number.isSafeInteger(d.version)&&d.version>=0&&d.members?.self&&Array.isArray(d.entries));
    const members=d.members, keys=Object.keys(members);
    insist(keys.every(k=>(k==="self"||validId(k))&&text(members[k])&&members[k].length<=20));
    insist(new Set(Object.values(members)).size===keys.length,"成员称呼重复");
    const seen=new Set();
    for(const group of ["entries","tasks","days"]){
      if(!(group in d))continue;
      insist(Array.isArray(d[group]));
      for(const r of d[group]){
        insist(typeof r.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&new Date(r.date).toISOString().slice(0,10)===r.date&&keys.includes(r.member));
        const id=group==="days"?r.member+r.date:r.id;
        insist(!seen.has(id));seen.add(id);
        if(group==="days"){validateValues(r.values);continue}
        insist(validId(id)&&text(r.body),"请核对记录内容");
        if(group==="entries") insist(categories.includes(r.category)&&["记录","问题"].includes(r.kind)&&typeof r.answer==="string");
        else insist(typeof r.done==="boolean");
      }
    }
    if("goals" in d){
      insist(d.goals&&typeof d.goals==="object"&&!Array.isArray(d.goals));
      for(const [id,g] of Object.entries(d.goals)){insist(keys.includes(id));validateValues(g)}
    }
    return d;
  }
  function apply(d,r) {
    const id=r.id||crypto.randomUUID().replaceAll("-","");
    const m=r.member, a=r.action;
    insist(d.version===r.version,"档案有更新，请复制草稿，刷新后重试");
    insist(Object.hasOwn(d.members,m));
    if(a==="restore")return {...validate(r.data),version:d.version+1};
    if(a==="rename"||a==="add") {
      insist(r.name.trim()&&r.name.trim().length<=20,"请核对成员称呼");
      d.members[a==="add"?id:m]=r.name.trim();
    }else if(a==="remove"){
      insist(m!=="self"&&["entries","days","tasks"].every(group=>!(d[group]||[]).some(x=>x.member===m)),"成员还有记录或待办，不能移除");
      delete d.members[m];if(d.goals)delete d.goals[m];
    }else if(a==="goals"){
      d.goals??={};
      if(Object.keys(r.values).length)d.goals[m]=r.values;else delete d.goals[m];
    }else if(a==="day"||a==="clearDay"){
      insist(r.date<=iso(),"请核对打卡日期");
      d.days=(d.days||[]).filter(x=>x.member!==m||x.date!==r.date);
      if(a==="day")d.days.push({member:m,date:r.date,values:r.values});
    }else{
      insist(["save","delete","task","removeTask"].includes(a));
      const group=["save","delete"].includes(a)?"entries":"tasks";
      const rows=d[group]??=[];
      const index=rows.findIndex(x=>x.id===id);
      if(r.id)insist(index>=0&&(a==="save"||rows[index].member===m),"未找到对应记录");
      if(index!==-1)rows.splice(index,1);
      if(a==="save"||a==="task"){
        const item={id,member:m,date:r.date,body:r.body.trim()};
        rows.unshift({...item,...(a==="task"?{done:r.done}:{category:r.category,kind:r.kind,answer:r.answer.trim()})});
      }
    }
    d.version++;
    return validate(d);
  }
  let store,key;
  const conflict="另一窗口更新了资料，请复制草稿后刷新";
  function open(){
    return new Promise((resolve,reject)=>{
      const q=indexedDB.open("GPTHealth-Web-v1",1);
      q.onupgradeneeded=()=>q.result.createObjectStore("records");
      q.onsuccess=()=>resolve(q.result);
      q.onerror=()=>reject(q.error);
    });
  }
  function access(next,expected){
    return new Promise((resolve,reject)=>{
      const tx=store.transaction("records",next?"readwrite":"readonly");
      const bucket=tx.objectStore("records");
      const get=bucket.get("family");
      get.onsuccess=()=>{
        if(next){
          if(get.result?.rev!==expected){tx.abort();return}
          bucket.put(next,"family");
        }
      };
      tx.oncomplete=()=>resolve(get.result);
      tx.onabort=()=>reject(tx.error||Error(conflict));
    });
  }
  async function write(d,salt,rev){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const bytes=new TextEncoder().encode(JSON.stringify(d));
    insist(bytes.length<23000000,"档案容量过大，请先导出备份");
    const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,bytes);
    await access({iv,cipher,salt,rev:crypto.randomUUID()},rev);
  }
  async function request(data){
    insist(key,"请先解锁");
    const current=await access();
    insist(current,"未找到档案，请刷新");
    const decoded=await crypto.subtle.decrypt({name:"AES-GCM",iv:current.iv},key,current.cipher);
    const state=validate(JSON.parse(new TextDecoder().decode(decoded)));
    if(!data)return state;
    const next=apply(state,data);
    await write(next,current.salt,current.rev);
    return next;
  }
  async function start(){
    const gate=$("gate"),form=$("unlock"),error=$("problem");
    try{
      store=await open();
      const current=await access();
      const setup=!current;
      $("gateTitle").textContent=setup?"创建本机档案":"解锁本机档案";
      $("enter").textContent=setup?"创建并进入":"解锁并进入";
      $("confirmField").hidden=!setup;
      $("pass2").required=setup;
      $("pass").autocomplete=setup?"new-password":"current-password";
      $("pass").focus();
      form.onsubmit=async e=>{
        e.preventDefault();
        error.textContent="";
        $("enter").disabled=true;
        try{
          const password=$("pass").value;
          insist(!setup||password===$("pass2").value,"两次密码输入不一致");
          const salt=current?.salt||crypto.getRandomValues(new Uint8Array(16));
          const material=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveKey"]);
          key=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
          if(setup)await write({members:{self:"我"},entries:[],version:0},salt,undefined);
          db=await request();
          render();
          form.reset();
          gate.hidden=true;
          document.body.classList.remove("locked");
          $("lock").onclick=()=>location.reload();
        }catch(e){
          key=undefined;
          error.textContent=e.name==="OperationError"?"无法解锁，请检查本机档案密码。":e.message;
        }finally{$("enter").disabled=false}
      };
    }catch{error.textContent="无法使用浏览器存储，请改用支持本地存储的常规浏览器窗口。"}
  }
  return {start,request};
})();
const request=vault.request;


async function change(data, after) {
  if (busy) return;
  busy = true;
  try {
    db = await request({ member: mid, version: db.version, ...data });
    $("modal").close();
    after?.();
    render();
    note("已加密保存到本浏览器");
  } catch (e) {
    alert("操作未完成，请核对页面。" + e.message);
  } finally {
    busy = false;
  }
}
function reset(id = mid) {
  hiddenRows.clear();
  anonymous = false;
  selected = iso();
  mid = id;
  page = "home";
  filter = "全部";
  query = cat = "";
  taskFilter = "未完成";
  metric = "water";
  scope = "30";
  period = "7";
}
async function load() {
  try {
    const next = await request();
    if (busy || $("modal").open || (db && db.version > next.version)) return;
    if (!next.members[mid]) reset("self");
    if (
      page === "file" &&
      db &&
      next.version !== db.version &&
      document.querySelector(".report")
    ) {
      note("资料已更新，请核对就诊摘要后再打印");
    }
    db = next;
    render();
  } catch (e) {
    alert("无法读取档案，请检查浏览器存储或刷新重试。" + e.message);
  }
}
function render() {
  $("choose").innerHTML = btn(
    "family",
    avatar(mid) +
      '<span class="grow">' +
      esc(db.members[mid]) +
      "</span>" +
      icon("down"),
    "",
    "",
  );
  $("nav").innerHTML = Object.entries(pages)
    .map(([k, v]) => btn("page", icon(k) + v, k, page === k ? "on" : ""))
    .join("");
  $("heading").textContent = pages[page];
  $("today").textContent = new Date().toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  $("view").innerHTML =
    '<div class="grid">' +
    { home, book, chart, task, calendar, file: report }[page]() +
    "</div>";
  if (page === "book")
    $("search").oninput = (e) => {
      query = e.target.value;
      $("list").innerHTML = journalList();
    };
}
function home() {
  const rows = mine("entries"),
    open = rows.filter(pending).length,
    due = tasks().filter((r) => !r.done),
    values = daily(iso());
  const greeting =
    new Date().getHours() < 12
      ? "早上好"
      : new Date().getHours() < 18
        ? "下午好"
        : "晚上好";
  return `<div class="hero">${$("scene").innerHTML}<div class="intro">
 <h2>${greeting}，${mid === "self" && db.members[mid] === "我" ? "今天感觉如何？" : esc(db.members[mid])}</h2>
 <p>今日待办 ${due.filter((r) => r.date === iso()).length} 项　·　待解答 ${open} 条</p>
 ${btn("day", icon("plus") + "今日打卡", iso(), "primary")}</div></div>
 <div class="stats">${Object.keys(metrics)
   .slice(0, 4)
   .map((k) => {
     const [name, unit, color] = metrics[k];
     return btn(
       "metric",
       `<span class="line">${badge(k, color)}今日${name}</span><span><strong>${values[k] ?? "—"}</strong>　<small>${unit}</small></span><small>${k in values ? "查看趋势 →" : "未记录　＋"}</small>${reference(k)}`,
       k,
       "card stat",
     );
   })
   .join("")}</div>
 <div class="split"><div class="card"><div class="line"><h2 class="grow">近期日记</h2>${btn("question", "＋ 记问题")}　${btn("page", "全部 →", "book")}</div>
 ${
   rows
     .slice(0, 4)
     .map(
       (r) =>
         `<div class="row line"><span class="tag">${r.category}</span><div class="grow">${btn("entry", esc(r.body.trim().split("\n")[0].slice(0, 24)), r.id)}</div><small>${r.date.slice(5)}</small></div>`,
     )
     .join("") || empty("book", "还没有日记", btn("new", "写下第一条记录"))
 }</div>
 <div class="card"><div class="line"><h2 class="grow">接下来</h2>${btn("addTask", "＋ 添加")}</div>
 ${due.slice(0, 4).map(taskRow).join("") || empty("task", "暂时没有待办", btn("addTask", "添加复查或生活计划"))}
 <div class="foot">${btn("page", "查看全部待办 →", "task")}</div></div></div>`;
}
function book() {
  return `<div class="line">${tabs("filter", choices(["全部", "记录", "待解答", "已解答"]), filter)}<span class="grow"></span>${btn("question", "＋ 记问题", "", "")}</div>
 <div class="line"><select id="cat" aria-label="按分类筛选">${options({ "": "全部分类", ...choices(categories) }, cat)}</select><input type="search" id="search" aria-label="搜索日记" placeholder="搜索内容、回复或日期" value="${esc(query)}"></div>
 <div id="list" class="grid">${journalList()}</div>`;
}
function journalList() {
  return (
    mine("entries")
      .filter(
        (r) =>
          (!cat || cat === r.category) &&
          (filter === "全部" ||
            filter ===
              (r.kind === "记录"
                ? "记录"
                : pending(r)
                  ? "待解答"
                  : "已解答")) &&
          [r.body, r.date, r.answer, r.category]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      )
      .map(
        (
          r,
        ) => `<article class="card"><div class="line"><span class="tag ${pending(r) ? "wait" : ""}">${r.kind === "记录" ? "记录" : pending(r) ? "待解答" : "已解答"}</span><b>${r.category}</b><small class="grow">${r.date}</small></div>
 <p>${esc(r.body)}</p>${r.answer ? '<p class="reply">' + esc(r.answer) + "</p>" : ""}
 <div class="foot">${btn("copy", "复制" + r.kind, r.id)}${btn("entry", pending(r) ? "添加回复 / 编辑" : "编辑", r.id, "")}</div></article>`,
      )
      .join("") || empty("book", "没有符合条件的内容", btn("new", "新增日记"))
  );
}
function taskRow(r) {
  return `<div class="line row"><button title="${r.done ? "重新打开" : "标记完成"}" aria-label="${r.done ? "重新打开" : "标记完成"}" data-a="toggle" data-id="${r.id}" class="compact ${r.done ? "primary" : ""}">${icon("check")}</button><div class="grow">
 <p class="${r.done ? "done" : ""}">${esc(r.body)}</p><small class="${!r.done && r.date < iso() ? "late" : ""}">${r.date} ${r.done ? "已完成" : r.date < iso() ? "已过期" : r.date === iso() ? "今天" : ""}</small></div>${btn("editTask", "编辑", r.id)}</div>`;
}
function task() {
  const list = tasks().filter((r) => r.done === (taskFilter === "已完成"));
  return `<div class="line">${tabs("taskFilter", choices(["未完成", "已完成"]), taskFilter)}<span class="grow"></span>${btn("ics", "导出日历")} ${btn("addTask", "＋ 新待办", "", "primary")}</div>
 <div class="card"><small>按计划日期排列 · 仅在平台内显示，无后台通知</small>${list.map(taskRow).join("") || empty("task", "暂无" + taskFilter + "事项")}</div>`;
}
function plot(days) {
  const [label, unit] = metrics[metric],
    length = Number(period);
  const samples = days.filter((r) => metric in r.values).reverse();
  if (!samples.length)
    return empty(
      "chart",
      "这段时间还没有" + label + "记录",
      btn("day", "添加测量值", iso()),
    );
  const values = samples.map((r) => r.values[metric]),
    max = Math.max(...values),
    min = Math.min(...values);
  const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
  const start = Date.parse(iso(1 - length));
  const x = (r) =>
    64 + (584 * (Date.parse(r.date) - start)) / 86400000 / (length - 1);
  const y = (v) => (max === min ? 100 : 170 - (140 * (v - min)) / (max - min));
  const rounds = (v) => Number(v.toFixed(2));
  const ticks = min === max ? [min] : [min, (min + max) / 2, max];
  return `<div class="line row"><strong>${label} · 平均 ${rounds(avg)} ${unit}</strong><small>已记录 ${values.length} 天　最低 ${min}　最高 ${max}</small></div>
 <svg class="chart" viewBox="0 0 695 222" role="img" aria-label="${label}趋势，平均 ${rounds(avg)} ${unit}">
 ${ticks.map((v) => `<text x="53" y="${y(v) + 5}" text-anchor="end">${rounds(v)}</text><path d="M64 ${y(v)}H648" stroke="#deebe3"/>`).join("")}
 ${[0, 0.25, 0.5, 0.75, 1].map((f) => `<text x="${64 + (584 * Math.round(f * (length - 1))) / (length - 1)}" y="207" text-anchor="middle">${iso(Math.round(f * (length - 1)) + 1 - length).slice(5)}</text>`).join("")}
 ${samples
   .map((r, i) => {
     const v = values[i],
       prev = samples[i - 1];
     const line =
       prev && Date.parse(r.date) - Date.parse(prev.date) === 86400000
         ? `<path d="M${x(prev)} ${y(values[i - 1])}L${x(r)} ${y(v)}" stroke="#378b71" stroke-width="3"/>`
         : "";
     return (
       line +
       `<circle cx="${x(r)}" cy="${y(v)}" r="5" fill="#167057"><title>${r.date} · ${v} ${unit}</title></circle>`
     );
   })
   .join(
     "",
   )}</svg><small>仅统计填写过的日期，缺失值留空。每天每项保留一个值。</small>`;
}
function table(days) {
  return (
    '<div class="table"><table><thead><tr><th>日期</th><th>已记录指标</th><th></th></tr></thead><tbody>' +
    days
      .map(
        (r) =>
          `<tr><td>${r.date}</td><td>${Object.entries(r.values)
            .map(([k, v]) => metrics[k][0] + " " + v + " " + metrics[k][1])
            .join("　")}</td><td>${btn("day", "编辑", r.date)}</td></tr>`,
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function chart() {
  const days = mine("days").filter(
    (r) => r.date >= iso(1 - Number(period)) && r.date <= iso(),
  );
  return `<div class="line">${tabs("period", { 7: "7 天", 30: "30 天", 90: "90 天" }, period)}<span class="grow"></span>${btn("goals", "设置目标")} ${btn("day", "＋ 记录指标", iso(), "primary")}</div>
 <section class="card"><select id="metric" aria-label="选择趋势指标">${options(Object.fromEntries(Object.entries(metrics).map(([k, v]) => [k, v[0] + " · " + v[1]])), metric)}</select> ${reference(metric)}${plot(days)}</section>
 <section class="card"><div class="line"><h2 class="grow">打卡明细</h2>${btn("csv", "导出当前时段 CSV")}</div>${days.length ? table(days) : empty("chart", "尚无数据")}</section>`;
}
const hiddenRows = new Set();
let anonymous = false;
function getReport() {
  const rows = mine("entries").filter(
    (r) =>
      r.date <= iso() && (!Number(scope) || r.date >= iso(1 - Number(scope))),
  );
  const days = mine("days").filter(
    (r) =>
      r.date <= iso() && (!Number(scope) || r.date >= iso(1 - Number(scope))),
  );
  const lines = [];
  for (const [title, pick] of [
    ["想问医生的问题", pending],
    [
      "症状、用药与检查",
      (r) =>
        !pending(r) && ["疾病症状", "用药", "检查报告"].includes(r.category),
    ],
    [
      "其他记录",
      (r) =>
        !pending(r) && !["疾病症状", "用药", "检查报告"].includes(r.category),
    ],
  ]) {
    const list = rows
      .filter(pick)
      .map((r) => [
        r.id,
        r.date +
          "　" +
          r.category +
          "\n" +
          r.body +
          (r.answer ? "\n回复或补充：" + r.answer : ""),
      ]);
    if (list.length) lines.push([title, list]);
  }
  if (days.length)
    lines.push([
      "每日指标",
      days.map((r) => [
        r.date,
        r.date +
          "　" +
          Object.entries(r.values)
            .map(([k, v]) => metrics[k][0] + " " + v + " " + metrics[k][1])
            .join("，"),
      ]),
    ]);
  return lines;
}
function report() {
  const groups = getReport();
  const all = groups.flatMap(([, rows]) => rows);
  const included = all.filter(([key]) => !hiddenRows.has(key)).length;
  return `<div class="line noPrint">${tabs("scope", { 7: "近 7 天", 30: "近 30 天", 0: "全部" }, scope)}
 <span class="grow"></span>${btn("print", "打印 / 存为 PDF", "", "primary")}</div>
 <div class="card noPrint"><div class="line"><b class="grow">已选 ${included} / ${all.length} 项</b>
 ${btn("showAll", "全选")}${btn("hideAll", "全不选")}${btn("anonymous", anonymous ? "显示成员称呼" : "隐藏成员称呼", "", "")}</div>
 <small>取消勾选的记录不会打印。隐藏称呼仅影响标题，请核对正文和打印预览中的个人信息。</small></div>
 <div class="card report"><h2>${anonymous ? "" : esc(db.members[mid]) + " · "}就诊摘要</h2>
 <small>${scope === "0" ? "全部日期至" : iso(1 - Number(scope)) + " 至"} ${iso()}　·　个人记录节选，仅供就诊沟通</small>
 ${
   groups
     .map(
       ([
         title,
         list,
       ]) => `<section class="row ${list.every(([id]) => hiddenRows.has(id)) ? "noPrint" : ""}"><h3>${title}</h3>
 ${list.map(([id, body]) => `<label class="reportItem row ${hiddenRows.has(id) ? "noPrint skipped" : ""}"><input aria-label="纳入摘要" type="checkbox" data-row="${id}" class="noPrint" ${hiddenRows.has(id) ? "" : "checked"}><span>${esc(body)}</span></label>`).join("")}</section>`,
     )
     .join("") || empty("file", "所选时段没有可汇总的记录")
 }</div>`;
}
function modal(title, body, submit, remove, label = "保存") {
  $("edit").innerHTML =
    `<div class="line"><h2 class="grow">${title}</h2><button aria-label="关闭" class="compact" data-a="close" type="button">${icon("close")}</button></div>${body}
 ${submit ? '<div class="foot">' + (remove ? btn("remove", "删除", "", "link danger") : "") + '<button type="submit" class="primary">' + label + "</button></div>" : ""}`;
  $("edit").onsubmit = (e) => {
    e.preventDefault();
    if (submit) submit();
  };
  if (remove)
    $("edit").querySelector("[data-a=remove]").onclick = () => {
      if (confirm("确定删除？此操作会移除当前内容。")) remove();
    };
  originalFields = formValues();
  if (!$("modal").open) $("modal").showModal();
}
function familySummary(id) {
  const open = (db.tasks || []).filter((t) => t.member === id && !t.done);
  const questions = db.entries.filter((r) => r.member === id && pending(r));
  return `<small class="flex">${open.filter((r) => r.date <= iso()).length} 到期 · ${open.length} 待办 · ${questions.length} 待答</small>`;
}
function family() {
  modal(
    "切换家庭成员",
    Object.entries(db.members)
      .map(
        ([id, name]) =>
          `<div class="line">${avatar(id)}<div class="grow">${btn("select", esc(name), id)}${familySummary(id)}</div>${id === mid ? '<span class="tag">当前</span>' : ""}${btn("rename", "管理", id)}</div>`,
      )
      .join("") + btn("add", "＋ 添加家庭成员", "", "primary"),
  );
}
function editMember(id) {
  modal(
    id ? "管理成员" : "添加成员",
    `<label>家庭称呼<input required id="name" maxlength="20" value="${esc(db.members[id] || "")}" placeholder="例如 妈妈"></label>`,
    () =>
      change(
        {
          action: id ? "rename" : "add",
          name: $("name").value,
          member: id || mid,
        },
        () => reset(id || Object.keys(db.members).at(-1)),
      ),
    id && id !== "self"
      ? () =>
          change({ action: "remove", member: id }, () =>
            reset(mid === id ? "self" : mid),
          )
      : null,
  );
}
function editEntry(r, kind = "记录", day = iso()) {
  modal(
    r ? "编辑" + r.kind : "新建" + kind,
    `<div class="fields">
 <label>成员<select id="person">${options(db.members, mid)}</select></label>
 <label>日期<input type="date" id="date" required value="${r?.date || day}"></label>
 <label>分类<select id="category">${options(choices(categories), r?.category || cat)}</select></label>
 <label>类型<select id="kind">${options(choices(["记录", "问题"]), r?.kind || kind)}</select></label></div>
 <label>内容<textarea id="body" rows="5" required maxlength="30000" placeholder="写下饮食、就诊情况或想问的问题">${esc(r?.body || "")}</textarea></label>
 <label>回复或补充<textarea id="answer" rows="3" maxlength="30000" placeholder="可复制问题到对话中提问，收到回复后填在这里">${esc(r?.answer || "")}</textarea></label>`,
    () =>
      change(
        {
          action: "save",
          id: r?.id,
          member: $("person").value,
          date: $("date").value,
          category: $("category").value,
          kind: $("kind").value,
          body: $("body").value,
          answer: $("answer").value,
        },
        () => {
          if (page !== "calendar" || mid !== $("person").value) {
            reset($("person").value);
            page = "book";
          }
        },
      ),
    r ? () => change({ action: "delete", id: r.id }) : null,
  );
}
function editTask(r, day = iso()) {
  modal(
    (r ? "编辑待办" : "新待办") + " · " + esc(db.members[mid]),
    `
 <label>计划日期<input id="date" type="date" required value="${r?.date || day}"></label>
 <label>事项<input id="body" required maxlength="300" placeholder="复诊、预约检查、整理报告…" value="${esc(r?.body || "")}"></label>`,
    () =>
      change(
        {
          action: "task",
          id: r?.id,
          date: $("date").value,
          body: $("body").value,
          done: r?.done || false,
        },
        () => {
          if (!r) taskFilter = "未完成";
        },
      ),
    r ? () => change({ action: "removeTask", id: r.id }) : null,
  );
}
function editDay(day, focus) {
  const values = daily(day);
  modal(
    "记录指标 · " + esc(db.members[mid]),
    `<label>日期<input required id="day" type="date" max="${iso()}" value="${day}"></label>
 <small>仅填有数据的项目。饮水、运动等填当天累计值，留空将清除该项。</small>
 <div class="fields">${Object.entries(metrics)
   .map(
     ([k, [label, unit]]) =>
       `<label>${label} · ${unit}<input type="number" min="0" step="any" id="${k}" placeholder="—" value="${values[k] ?? ""}"></label>`,
   )
   .join("")}</div>`,
    () => {
      if (day !== $("day").value) return;
      const updated = {};
      for (const k of Object.keys(metrics))
        if ($(k).value !== "") updated[k] = $(k).valueAsNumber;
      change({ action: "day", date: day, values: updated }, () => {
        if (!(metric in updated)) metric = Object.keys(updated)[0];
      });
    },
    Object.keys(values).length
      ? () => change({ action: "clearDay", date: day })
      : null,
  );
  $("day").onchange = () => {
    if (!$("day").checkValidity()) return;
    const dirty = Object.keys(metrics).some(
      (k) => $(k).value !== String(values[k] ?? ""),
    );
    if (dirty && !confirm("切换日期会丢弃未保存的输入，继续吗？")) {
      $("day").value = day;
      return;
    }
    editDay($("day").value);
  };
  if (focus) $(focus).focus();
}
function download(name, data, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function files() {
  modal(
    "浏览器档案与备份",
    `<p>记录加密保存在本浏览器，不会自动同步。清除网站数据前请导出加密备份。</p>
 <p>备份包含所有成员的日记、问题、指标和待办。请将文件放在私密位置。</p>
 ${btn("encrypted", "导出加密备份", "", "primary")} ${btn("backup", "导出明文 JSON", "", "")}
 <h3>从本机文件恢复</h3><small>恢复会替换全家数据。请先导出当前备份。网页版无自动快照，导入会覆盖本浏览器里所有成员的记录。</small>
 <label>选择 JSON 或加密备份<input type="file" id="import" accept=".json,.gph"></label>
 <label id="passbox" hidden>备份密码<input id="restorePass" type="password" maxlength="256" autocomplete="off"></label>
 ${btn("restore", "核对并恢复", "", "danger")}`,
  );
}
document.addEventListener("change", (e) => {
  if (e.target.id === "import") {
    $("passbox").hidden = !e.target.files[0]?.name
      .toLowerCase()
      .endsWith(".gph");
    $("restorePass").value = "";
  }
});
async function restore() {
  const file = $("import").files[0];
  if (!file) return alert("请先选择文件");
  if (file.size > 24000048) return alert("文件超过恢复大小限制");
  let data;
  try {
    if (file.name.toLowerCase().endsWith(".gph")) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.length < 48 || !marker.every((v, i) => v === bytes[i]))
        throw Error();
      const key = await backupKey(
        $("restorePass").value,
        bytes.slice(4, 20),
        "decrypt",
      );
      const decoded = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.slice(20, 32), additionalData: marker },
        key,
        bytes.slice(32),
      );
      data = JSON.parse(new TextDecoder().decode(decoded));
    } else data = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
    const total = Object.keys(data.members).length;
    if (
      !confirm(
        "备份含 " +
          total +
          " 名成员、" +
          data.entries.length +
          " 条日记、" +
          (data.days || []).length +
          " 天打卡、" +
          (data.tasks || []).length +
          " 条待办。确认替换当前全家数据？",
      )
    )
      return;
  } catch {
    return alert("无法读取备份，请检查文件及密码");
  }
  await change({ action: "restore", data }, () => reset("self"));
}
function csv() {
  const keys = Object.keys(metrics);
  const rows = mine("days").filter(
    (r) => r.date >= iso(1 - Number(period)) && r.date <= iso(),
  );
  if (!rows.length) return note("所选时段没有数据");
  const data = [
    ["日期", ...keys.map((k) => metrics[k].slice(0, 2).join(" / "))],
    ...rows.map((r) => [r.date, ...keys.map((k) => r.values[k] ?? "")]),
  ];
  download(
    "个人指标-" + iso() + ".csv",
    "\uFEFF" + data.map((r) => r.join(",")).join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
document.addEventListener("click", async (e) => {
  const target = e.target.closest("[data-a]");
  if (!target || !db || busy) return;
  const { a, id } = target.dataset;
  const entry = () => mine("entries").find((r) => r.id === id);
  const item = () => tasks().find((r) => r.id === id);
  switch (a) {
    case "refresh":
      return load();
    case "page":
      page = id;
      window.scrollTo(0, 0);
      break;
    case "family":
      return family();
    case "select":
      $("modal").close();
      reset(id);
      break;
    case "add":
      return editMember();
    case "rename":
      return editMember(id);
    case "close":
      if (canLeave()) $("modal").close();
      return;
    case "encrypted":
      return secureExport();
    case "filter":
      filter = id;
      break;
    case "new":
      return editEntry();
    case "question":
      return editEntry(null, "问题");
    case "entry":
      return editEntry(entry());
    case "addTask":
      return editTask();
    case "editTask":
      return editTask(item());
    case "taskFilter":
      taskFilter = id;
      break;
    case "toggle":
      return change({ ...item(), action: "task", done: !item().done });
    case "plan":
      return editTask(null, selected);
    case "writeDay":
      return editEntry(null, "记录", selected);
    case "selectDay":
      selected = id;
      break;
    case "month":
      shiftMonth(Number(id));
      break;
    case "goals":
      return editGoals();
    case "day":
      return editDay(id);
    case "metric":
      if (!(id in daily(iso()))) return editDay(iso(), id);
      metric = id;
      page = "chart";
      break;
    case "period":
      period = id;
      break;
    case "scope":
      scope = id;
      break;
    case "anonymous":
      anonymous = !anonymous;
      break;
    case "showAll":
    case "hideAll":
      for (const [, list] of getReport()) {
        for (const [key] of list) {
          if (a === "showAll") hiddenRows.delete(key);
          else hiddenRows.add(key);
        }
      }
      break;
    case "print":
      if (!document.querySelector(".reportItem:not(.skipped)"))
        return note("请至少选择一条内容");
      return window.print();
    case "csv":
      return csv();
    case "ics":
      return exportAgenda();
    case "files":
      return files();
    case "backup":
      try {
        download(
          "家庭健康备份-" + Date.now() + ".json",
          JSON.stringify(await request(), null, 2),
          "application/json",
        );
      } catch (e) {
        alert("导出失败。" + e.message);
      }
      return;
    case "restore":
      return restore();
    case "copy": {
      const r = entry(),
        content = [r.date, r.category, r.body, r.answer]
          .filter(Boolean)
          .join("\n");
      try {
        await navigator.clipboard.writeText(content);
        note("已复制到剪贴板");
      } catch {
        prompt("请手动复制", content);
      }
      return;
    }
    default:
      return;
  }
  render();
});
document.addEventListener("change", (e) => {
  if (e.target.id === "cat") {
    cat = e.target.value;
    render();
  }
  if (e.target.id === "metric") {
    metric = e.target.value;
    render();
  }
});
$("manage").prepend(
  document.createRange().createContextualFragment(icon("family")),
);
$("files").prepend(
  document.createRange().createContextualFragment(icon("files")),
);
$("files").setAttribute("aria-label", "备份与恢复");
$("refresh").innerHTML = icon("refresh");
document.addEventListener("visibilitychange", () => {
  if (
    !document.hidden &&
    db &&
    !busy &&
    !$("modal").open &&
    document.activeElement !== $("search")
  )
    load();
});
queueMicrotask(vault.start);
function editGoals() {
  const current = db.goals?.[mid] || {};
  const keys = [
    "water",
    "sleep",
    "exercise",
    "weight",
    "jump",
    "screen",
    "protein",
  ];
  modal(
    "个人目标 · " + esc(db.members[mid]),
    `<p class="muted">填写你自己设定的参考值。留空即可取消该项，目标不会自动写入打卡。</p>
 <div class="fields">${keys.map((k) => `<label>${metrics[k][0]} · ${metrics[k][1]}<input type="number" id="goal-${k}" min="0" step="any" value="${current[k] ?? ""}" placeholder="未设定"></label>`).join("")}</div>`,
    () => {
      const values = {};
      for (const k of keys)
        if ($("goal-" + k).value !== "")
          values[k] = $("goal-" + k).valueAsNumber;
      change({ action: "goals", values });
    },
  );
}
function reference(k) {
  const value = db.goals?.[mid]?.[k];
  return value === undefined
    ? ""
    : `<small class="target">个人目标 ${value} ${metrics[k][1]}</small>`;
}
function calendar() {
  const month = selected.slice(0, 7),
    first = month + "-01";
  const lead = (new Date(first + "T12:00:00").getDay() + 6) % 7;
  const count = new Date(
    Number(month.slice(0, 4)),
    Number(month.slice(5)),
    0,
  ).getDate();
  const days = mine("days"),
    entries = mine("entries"),
    items = tasks();
  const group = (list) =>
    new Set(list.filter((r) => r.date.startsWith(month)).map((r) => r.date));
  const dates = [group(entries), group(days), group(items)];
  const currentEntries = entries.filter((r) => r.date === selected),
    currentTasks = items.filter((r) => r.date === selected);
  const data = daily(selected);
  const labels = ["日记", "指标", "待办"];
  return `<div class="split">
 <div class="card">
 <div class="line">${btn("month", "‹ 上月", "-1")}<h2 class="grow center">${month.replace("-", " 年 ")} 月</h2>${btn("month", "下月 ›", "1")}</div>
 <div class="month">${Array.from("一二三四五六日")
   .map((s) => "<small>" + s + "</small>")
   .join("")}
 ${"<span></span>".repeat(lead)}
 ${Array.from({ length: count }, (_, i) => {
   const day = month + "-" + String(i + 1).padStart(2, "0");
   const dots = dates
     .map((set, k) =>
       set.has(day)
         ? '<i class="dot d' + k + '" aria-label="' + labels[k] + '"></i>'
         : "",
     )
     .join("");
   return btn(
     "selectDay",
     i + 1 + '<span class="dots">' + dots + "</span>",
     day,
     (day === selected ? "picked " : "") + (day === iso() ? "today" : ""),
   );
 }).join("")}</div>
 <div class="line">${labels.map((s, k) => '<small><i class="dot d' + k + '"></i> ' + s + " " + dates[k].size + " 天</small>").join("")}<span class="grow"></span>${btn("selectDay", "今天", iso())}</div>
 </div>
 <div class="card"><div class="line"><h2 class="grow">${selected}</h2>${btn("plan", "＋ 待办")}</div>
 <div class="row"><div class="line"><h3 class="grow">当天指标</h3>${selected <= iso() ? btn("day", "填写 / 编辑", selected) : ""}</div>
 <div class="line">${
   Object.entries(data)
     .map(
       ([k, v]) =>
         '<span class="tag">' +
         metrics[k][0] +
         " " +
         v +
         " " +
         metrics[k][1] +
         "</span>",
     )
     .join("") || "<small>没有打卡</small>"
 }</div></div>
 <div class="row"><div class="line"><h3 class="grow">日记与问题</h3>${btn("writeDay", "＋ 写日记")}</div>
 ${currentEntries.map((r) => "<div>" + btn("entry", esc(r.body.trim().split("\n")[0].slice(0, 40)), r.id) + "</div>").join("") || "<small>暂无日记</small>"}</div>
 <div class="row"><h3>待办</h3>${currentTasks.map(taskRow).join("") || "<small>暂无待办</small>"}</div>
 </div></div>`;
}
function shiftMonth(by) {
  const d = new Date(selected.slice(0, 7) + "-01T12:00:00");
  d.setMonth(d.getMonth() + by);
  if (d.getFullYear() < 1000 || d.getFullYear() > 9999) return;
  selected =
    d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-01";
}

// Fold long UTF-8 lines without splitting a character (RFC 5545).
function calendarLine(text) {
  const encoder = new TextEncoder();
  let line = "",
    length = 0;
  for (const c of text) {
    const bytes = encoder.encode(c).length;
    if (length + bytes > 75) {
      line += "\r\n ";
      length = 1;
    }
    line += c;
    length += bytes;
  }
  return line;
}
function exportAgenda() {
  const items = tasks().filter((r) => !r.done);
  if (!items.length) return note("暂无未完成待办");
  if (
    !confirm(
      "将当前成员的未完成待办导出为全天事件。文件会包含待办文字，导入第三方日历可能同步至云端。继续吗？",
    )
  )
    return;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GPTHealth//Family Agenda//ZH",
  ];
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  for (const r of items) {
    const text = r.body
      .replace(/\\/g, "\\\\")
      .replace(/\r\n?|\n/g, "\\n")
      .replace(/[;,]/g, "\\$&");
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + r.id + "@gpthealth.local",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + r.date.replaceAll("-", ""),
      "CLASS:PRIVATE",
      "SUMMARY:" + text,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR", "");
  download(
    "待办-" + iso() + ".ics",
    lines.map(calendarLine).join("\r\n"),
    "text/calendar;charset=utf-8",
  );
}

document.addEventListener("change", (e) => {
  const key = e.target.dataset.row;
  if (!key) return;
  if (e.target.checked) hiddenRows.delete(key);
  else hiddenRows.add(key);
  const scroll = window.scrollY;
  render();
  document
    .querySelector('[data-row="' + key + '"]')
    ?.focus({ preventScroll: true });
  window.scrollTo(0, scroll);
});

// GPH1: magic + 16-byte salt + 12-byte IV + authenticated ciphertext.
// Never send the passphrase to the HTTP server or persist it in browser storage.
const marker = new TextEncoder().encode("GPH1");
async function backupKey(password, salt, usage) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}
function secureExport() {
  modal(
    "导出加密备份",
    `<p>请单独保管密码。忘记密码将无法恢复此备份。备份密码与本机档案密码相互独立。</p>
 <label>备份密码<input type="password" required minlength="12" maxlength="256" id="secret" autocomplete="new-password" placeholder="至少 12 个字符，请使用独立长密码"></label>
 <label>再次输入密码<input type="password" required maxlength="256" id="repeat" autocomplete="new-password"></label>`,
    async () => {
      if (busy) return;
      const pw = $("secret").value;
      if (pw !== $("repeat").value) return alert("两次输入不一致");
      busy = true;
      try {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await backupKey(pw, salt, "encrypt");
        const bytes = new TextEncoder().encode(JSON.stringify(await request()));
        const cipher = await crypto.subtle.encrypt(
          { name: "AES-GCM", iv, additionalData: marker },
          key,
          bytes,
        );
        download(
          "家庭健康备份-" + Date.now() + ".gph",
          new Blob([marker, salt, iv, cipher]),
          "application/octet-stream",
        );
        $("modal").close();
        note("已生成加密备份");
      } catch {
        alert("加密导出未完成。请检查浏览器支持和存储空间。");
      } finally {
        busy = false;
      }
    },
    null,
    "加密并下载",
  );
}
let originalFields = "";
function formValues() {
  return JSON.stringify(
    Array.from(
      $("edit").querySelectorAll("input:not([type=password]),select,textarea"),
    ).map((el) => el.value),
  );
}
function dirty() {
  return (
    $("modal").open &&
    $("edit").querySelector('[type="submit"]') &&
    originalFields !== formValues()
  );
}
function canLeave() {
  return !busy && (!dirty() || confirm("当前内容尚未保存，确认放弃本次修改？"));
}
$("modal").addEventListener("cancel", (e) => {
  if (!canLeave()) e.preventDefault();
});
$("modal").addEventListener("close", () => {
  for (const el of $("edit").querySelectorAll('input[type="password"]'))
    el.value = "";
});
window.addEventListener("beforeunload", (e) => {
  if (dirty() || busy) {
    e.preventDefault();
    e.returnValue = true;
  }
});
