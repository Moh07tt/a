(() => {
  "use strict";
  const PROJECT_URL = "https://mbxsqcycczdkrzuwdslx.supabase.co";
  const PUBLISHABLE_KEY = "sb_publishable_FGd6qsU0_00102p-pgrU2g_pcm0efbN";
  const API = PROJECT_URL + "/rest/v1/site_comments";
  const $ = (id) => document.getElementById(id);
  const form = $("visitorCommentForm");
  const list = $("visitorCommentsList");
  if (!form || !list) return;
  const ar = () => (document.documentElement.lang || "").toLowerCase().startsWith("ar") ||
    (new URLSearchParams(location.search).get("lang") === "ar");
  const words = {
    ar: {title:"آراء الزوار وتعليقاتهم",intro:"شاركنا رأيك أو اقتراحك لتطوير المنصة. التعليقات تظهر بعد المراجعة.",name:"الاسم أو اللقب",namePh:"اسمك أو لقبك",content:"تعليقك أو اقتراحك",contentPh:"اكتب رأيك أو اقتراحك هنا...",send:"إرسال التعليق",sending:"جارٍ الإرسال...",note:"سيُرسل التعليق للمراجعة قبل ظهوره للزوار. لا تكتب معلومات شخصية أو حساسة.",list:"آخر التعليقات المعتمدة",loading:"جارٍ تحميل التعليقات...",empty:"لا توجد تعليقات معتمدة بعد. كن أول من يشارك رأيه!",sent:"تم استلام تعليقك. سيظهر بعد مراجعته.",failed:"تعذر إرسال التعليق. حاول مرة أخرى لاحقاً.",loadFailed:"تعذر تحميل التعليقات حالياً.",count:"تعليق",invalid:"اكتب اسماً وتعليقاً صالحين."},
    en: {title:"Visitor comments & feedback",intro:"Share your feedback or suggest an improvement. Comments appear after moderation.",name:"Name or nickname",namePh:"Your name or nickname",content:"Your comment or suggestion",contentPh:"Write your feedback or suggestion...",send:"Submit comment",sending:"Submitting...",note:"Your comment is reviewed before it appears publicly. Do not include personal or sensitive information.",list:"Latest approved comments",loading:"Loading comments...",empty:"No approved comments yet. Be the first to share feedback!",sent:"Your comment was received and will appear after review.",failed:"Could not submit your comment. Please try again later.",loadFailed:"Comments are temporarily unavailable.",count:"comments",invalid:"Enter a valid name and comment."}
  };
  function setLanguage() {
    const t = ar() ? words.ar : words.en;
    const set = (selector, value) => { const node=document.querySelector(selector); if(node) node.textContent=value; };
    set("[data-comments-title]",t.title); set("[data-comments-intro]",t.intro);
    set("[data-comments-name-label]",t.name); set("[data-comments-text-label]",t.content);
    set("[data-comments-submit]",t.send); set("[data-comments-note]",t.note);
    set("[data-comments-list-title]",t.list);
    $("visitorCommentName").placeholder=t.namePh; $("visitorCommentText").placeholder=t.contentPh;
    return t;
  }
  const headers = { apikey:PUBLISHABLE_KEY, Authorization:"Bearer "+PUBLISHABLE_KEY, "Content-Type":"application/json" };
  function safeText(value) { return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g," ").trim(); }
  function render(items) {
    const t=setLanguage(); list.replaceChildren();
    $("visitorCommentCount").textContent=items.length+" "+t.count;
    if(!items.length){const p=document.createElement("p");p.className="visitor-comments-empty";p.textContent=t.empty;list.append(p);return;}
    items.forEach(item=>{
      const article=document.createElement("article");article.className="visitor-comment-item";
      const header=document.createElement("header");const name=document.createElement("b");name.textContent=safeText(item.nickname)||"Visitor";
      const time=document.createElement("time");const date=new Date(item.created_at);time.dateTime=date.toISOString();time.textContent=new Intl.DateTimeFormat(ar()?"ar-IQ":"en-GB",{dateStyle:"medium"}).format(date);
      const body=document.createElement("p");body.textContent=safeText(item.content);
      header.append(name,time);article.append(header,body);list.append(article);
    });
  }
  async function load() {
    const t=setLanguage();list.textContent=t.loading;
    try {
      const response=await fetch(API+"?select=id,nickname,content,created_at&status=eq.approved&order=created_at.desc&limit=30",{headers,cache:"no-store"});
      if(!response.ok) throw new Error("HTTP "+response.status);
      render(await response.json());
    } catch(error) { list.textContent=t.loadFailed+" ("+(error.message||"network error")+")"; console.warn("Visitor comments unavailable",error); }
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();const t=setLanguage();
    const nickname=safeText($("visitorCommentName").value).slice(0,40);
    const content=safeText($("visitorCommentText").value).slice(0,1000);
    const status=$("visitorCommentStatus");
    if(nickname.length<2||content.length<3){status.className="visitor-comment-status is-error";status.textContent=t.invalid;return;}
    const button=$("visitorCommentSubmit");button.disabled=true;button.textContent=t.sending;status.className="visitor-comment-status";status.textContent="";
    try{
      const response=await fetch(API,{method:"POST",headers:{...headers,Prefer:"return=minimal"},body:JSON.stringify({nickname,content,status:"pending"})});
      if(!response.ok){const detail=await response.text();throw new Error("HTTP "+response.status+" "+detail.slice(0,180));}
      form.reset();status.className="visitor-comment-status is-success";status.textContent=t.sent;
    }catch(error){status.className="visitor-comment-status is-error";status.textContent=t.failed+" ("+(error.message||"network error")+")";console.warn("Comment submission failed",error);}
    finally{button.disabled=false;button.textContent=t.send;}
  });
  window.addEventListener("msa:language-change",setLanguage);
  setLanguage();load();
})();