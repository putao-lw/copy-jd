(() => {
  'use strict';
  if (window.__bossCopyLoaded) return;
  window.__bossCopyLoaded = true;
  const TITLE = '职位描述';
  const STOPS = new Set(['公司介绍','公司信息','工商信息','工作地址','职位福利','职位亮点','安全提示','推荐职位','相似职位','BOSS 信息','BOSS信息','公司环境']);
  const JUNK = new Set(['不合适','微信扫码分享','举报','立即沟通','收藏']);
  const RECRUITER_MARKERS = ['去App与BOSS随时沟通', '前往App与BOSS随时沟通'];
  const ID = 'boss-job-copy-extension-host';
  let currentJobDescription = '', currentHash = '', timer = 0, restoreTimer = 0, extracting = false, lastHref = location.href, button;

  function normalizeText(text) { return String(text || '').replace(/[\u200B-\u200D\u2060\uFEFF]/g,'').replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim(); }
  function exact(el) { return normalizeText(el.textContent).replace(/\s+/g,' '); }
  function isVisible(el) { if (!(el instanceof Element) || !el.isConnected) return false; const s=getComputedStyle(el),r=el.getBoundingClientRect(); return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)!==0&&r.width>0&&r.height>0; }
  function findExactTextElements(text) { const out=[]; const w=document.createTreeWalker(document.body||document.documentElement,NodeFilter.SHOW_ELEMENT,{acceptNode(n){ if(n.id===ID||n.closest?.(`#${ID}`)) return NodeFilter.FILTER_REJECT; return isVisible(n)&&exact(n)===text?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP; }}); while(w.nextNode()) out.push(w.currentNode); return out; }
  function findDescriptionHeading() { return findExactTextElements(TITLE).sort((a,b)=>{const score=e=>{const r=e.getBoundingClientRect();return (/^H[1-6]$/.test(e.tagName)||e.getAttribute('role')==='heading'?35:0)+(r.left>innerWidth*.3?25:0)+(e.children.length===0?10:0);};return score(b)-score(a);})[0]||null; }
  function scoreDescriptionContainer(el,heading) { if(!isVisible(el)||!el.contains(heading)) return -Infinity; const text=normalizeText(el.innerText||el.textContent),i=text.indexOf(TITLE),after=normalizeText(text.slice(i+TITLE.length)),r=el.getBoundingClientRect(); if(i<0||after.length<30||after.length>15000||r.width<180)return -Infinity; return Math.min(after.length,2000)/50+(r.left>innerWidth*.25?35:0)+(r.width<innerWidth*.75?20:0)-el.querySelectorAll('a').length*1.5-(el.querySelectorAll('li').length>30?45:0)-Math.max(0,text.length-after.length-TITLE.length)/300; }
  function findDescriptionContainer(heading) { const a=[];let n=heading.parentElement;for(let d=0;n&&d<7&&n!==document.body;d++,n=n.parentElement)a.push({n,s:scoreDescriptionContainer(n,heading),d});a.sort((x,y)=>y.s-x.s||x.d-y.d);return Number.isFinite(a[0]?.s)?a[0].n:null; }
  function findDetailScope(heading) { let scope=heading.parentElement;for(let i=0;scope&&i<8;i++,scope=scope.parentElement){const r=scope.getBoundingClientRect(),headings=scope.querySelectorAll('h1,h2,h3,[role="heading"]');if(r.width>=300&&r.left>innerWidth*.2&&(headings.length>=2||scope.querySelector('[data-job-name],[data-company-name],a[href*="/gongsi/"],a[href*="/company/"]')))return scope;}return document.body; }
  function cleanField(text) { return normalizeText(text).replace(/\n/g,' ').replace(/\s{2,}/g,' ').trim(); }
  function findJobName(heading,scope) {
    // BOSS 当前结构中，详情头部位于“职位描述”的同一详情卡内。
    const detailBox=heading.closest('.job-detail-box')||scope;
    const detailName=detailBox.querySelector('.job-detail-info .job-name,[data-job-name],[aria-label*="职位名称"]');
    if(detailName&&isVisible(detailName)){const text=cleanField(detailName.innerText||detailName.textContent);if(text.length>=2&&text.length<=100)return text;}
    const hr=heading.getBoundingClientRect();
    const candidates=[...scope.querySelectorAll('h1,h2,h3,[role="heading"],[data-job-name],[aria-label*="职位名称"]')]
      .filter(el=>isVisible(el)&&el!==heading).map(el=>{const text=cleanField(el.innerText||el.textContent),r=el.getBoundingClientRect();let score=0;if(r.top<hr.top)score+=40;if(r.left>innerWidth*.25)score+=20;if(el.tagName==='H1')score+=30;if(el.hasAttribute('data-job-name')||el.getAttribute('aria-label')?.includes('职位名称'))score+=50;score-=Math.abs(hr.top-r.top)/50;return{text,score};})
      .filter(x=>x.text.length>=2&&x.text.length<=100&&!STOPS.has(x.text)&&x.text!==TITLE).sort((a,b)=>b.score-a.score);
    return candidates[0]?.text||'';
  }
  function findCompanyName(heading,scope) {
    const detailBox=heading.closest('.job-detail-box')||scope;
    // “查看更多信息”的 URL 含当前 job id，可据此关联左侧当前岗位卡，避免取到其他公司。
    const currentLink=detailBox.querySelector('a[ka^="company_more_job_"],a.more-job-btn[href*="/job_detail/"]');
    const jobId=currentLink?.getAttribute('href')?.match(/\/job_detail\/([^.?/]+)/)?.[1];
    if(jobId){const cardLink=[...document.querySelectorAll(`a[href*="/job_detail/${CSS.escape(jobId)}"]`)].find(link=>link.closest('li,article,[role="listitem"]'));const card=cardLink?.closest('li,article,[role="listitem"]');const company=card?.querySelector('a[href*="/gongsi/"] .boss-name,a[href*="/company/"] [class*="name"],a[ka^="company_logo_click"] .boss-name');const text=cleanField(company?.innerText||company?.textContent);if(text.length>=2&&text.length<=80)return text;}
    // 右侧招聘者属性通常为“公司名 · 职位”，作为可见 DOM 回退。
    const attr=detailBox.querySelector('.job-boss-info .boss-info-attr');
    if(attr&&isVisible(attr)){const text=cleanField(attr.innerText||attr.textContent).split(/\s*[·|]\s*/)[0];if(text.length>=2&&text.length<=80)return text;}
    const hr=heading.getBoundingClientRect();
    const selectors='a[href*="/gongsi/"],a[href*="/company/"],[data-company-name],[aria-label*="公司名称"],[itemprop="hiringOrganization"]';
    const candidates=[...scope.querySelectorAll(selectors)].filter(isVisible).map(el=>{const text=cleanField(el.innerText||el.textContent||el.getAttribute('aria-label')),r=el.getBoundingClientRect();let score=0;if(el.hasAttribute('data-company-name')||el.getAttribute('aria-label')?.includes('公司名称'))score+=60;if(r.left>innerWidth*.25)score+=20;if(r.top<hr.bottom+1200)score+=10;score-=Math.abs(hr.top-r.top)/100;return{text,score};}).filter(x=>x.text.length>=2&&x.text.length<=80&&!JUNK.has(x.text)).sort((a,b)=>b.score-a.score);
    return candidates[0]?.text||'';
  }
  function cleanClonedContainer(root) {
    // 页面把反爬干扰词放进 CSS 隐藏节点；克隆后先解析这些局部规则，再删除节点。
    const hiddenClasses=new Set();
    root.querySelectorAll('style').forEach(style=>{const css=style.textContent||'';const rule=/\.([\w-]+)\s*\{([^}]*)\}/g;let match;while((match=rule.exec(css))){if(/display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0\b|width\s*:\s*0(?:\.\d+)?px[\s\S]*height\s*:\s*0(?:\.\d+)?px/i.test(match[2]))hiddenClasses.add(match[1]);}});
    for(const className of hiddenClasses)root.querySelectorAll(`.${CSS.escape(className)}`).forEach(n=>n.remove());
    root.querySelectorAll('script,style,noscript,svg,canvas,input,textarea,button,iframe,[aria-hidden="true"],[hidden]').forEach(n=>n.remove());
    root.querySelectorAll('*').forEach(n=>{const text=exact(n);if(JUNK.has(text)||RECRUITER_MARKERS.some(marker=>text===marker)||(RECRUITER_MARKERS.some(marker=>text.includes(marker))&&/[先生女士].{0,30}(?:活跃|BOSS)/.test(text)))n.remove();});return root;
  }
  function extractNodesAfterHeading(heading,container) { const range=document.createRange(),root=document.createElement('div'); try{range.setStartAfter(heading);range.setEnd(container,container.childNodes.length);root.append(range.cloneContents());}finally{range.detach();} const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT);while(w.nextNode()){if(STOPS.has(exact(w.currentNode))){const cut=document.createRange();cut.setStartBefore(w.currentNode);cut.setEnd(root,root.childNodes.length);cut.deleteContents();break;}}return cleanClonedContainer(root); }
  function removeRecruiterTail(text) {
    let cutAt = text.length;
    // 招聘者卡片可能与正文最后一行粘连，因此按姓名、活跃状态和 App 提示组合识别。
    const recruiter = /\s[\u4e00-\u9fff·]{1,12}(?:先生|女士)\s+(?:(?:刚刚|今日|最近|本月)\s*)?活跃[\s\S]*?(?=去App与BOSS随时沟通|前往App与BOSS随时沟通|$)/;
    const match = recruiter.exec(text);
    if (match) cutAt = Math.min(cutAt, match.index);
    for (const marker of RECRUITER_MARKERS) {
      const index = text.indexOf(marker);
      if (index >= 0) cutAt = Math.min(cutAt, index);
    }
    return normalizeText(text.slice(0, cutAt));
  }
  function formatDescriptionText(root) { const seen=new Set();const text=normalizeText((root.innerText||root.textContent||'').split('\n').filter(line=>{const v=normalizeText(line);if(JUNK.has(v)||RECRUITER_MARKERS.some(marker=>v===marker))return false;if(v&&seen.has(v)&&v.length>12)return false;if(v)seen.add(v);return true;}).join('\n'));return removeRecruiterTail(text); }
  function firstVisible(root,selectors){for(const selector of selectors){const element=[...root.querySelectorAll(selector)].find(isVisible);if(element)return element;}return null;}
  function fieldText(element){return cleanField(element?.innerText||element?.textContent||element?.getAttribute?.('title')||'').replace(/^·\s*/,'');}
  function bodyText(element){if(!element)return '';const clone=cleanClonedContainer(element.cloneNode(true));return formatDescriptionText(clone).replace(/^(?:岗位职责|职位描述|职位介绍)\s*[：:]?\s*/,'');}
  function fixedResult(job,company,body){job=cleanField(job);company=cleanField(company);body=normalizeText(body);if(body.length<20||body.length>20000)return '';return `岗位名字：${job||'未识别'}\n公司名字：${company||'未识别'}\n岗位职责：${body}`;}
  function extract51Job(){const job=fieldText(firstVisible(document,['.job-header h1[title]','h1[title]','.job-header h1']));const company=fieldText(firstVisible(document,['a.com_name[href*="51job.com"]','a[href*="/co"][class*="com"]']));const body=bodyText(firstVisible(document,['.job-detail .job_msg','.job_msg','[class*="job_msg"]']));return fixedResult(job,company,body);}
  function extractLiepin(){const intro=firstVisible(document,['[data-selector="job-intro-content"]']);const scope=intro?.closest('main,article,[class*="job-detail"],[class*="job-content"]')||document;const job=fieldText(firstVisible(scope,['.job-title','[data-selector="job-title"]']))||fieldText(firstVisible(document,['.job-title']));const company=fieldText(firstVisible(scope,['a[href*="/company/"] .name','a[href*="/company/"]']))||fieldText(firstVisible(document,['a[href*="/company/"] .name','a[href*="/company/"]']));return fixedResult(job,company,bodyText(intro));}
  function extractShixiseng(){const heading=[...document.querySelectorAll('*')].find(el=>isVisible(el)&&/^(?:职位描述|岗位描述)\s*[：:]?$/.test(exact(el)));const section=heading?.parentElement;const description=firstVisible(section||document,['.job_part','[class*="job-part"]'])||heading?.nextElementSibling;const job=fieldText(firstVisible(document,['.new_job_name','[data-job-name]','[class*="job-name"]']));const company=fieldText(firstVisible(document,['a.com-name','[data-company-name]','a[href*="/company"] [class*="name"]']));return fixedResult(job,company,bodyText(description));}
  function extractZhaopin(){const heading=[...document.querySelectorAll('h1,h2,h3,h4,[role="heading"]')].find(el=>isVisible(el)&&exact(el)===TITLE);const card=heading?.closest('.seo-card,article,section')||heading?.parentElement?.parentElement;const description=firstVisible(card||document,['.describtion-card__detail-content','[class*="description-card__detail"]','.seo-card__content']);const job=fieldText(firstVisible(document,['h1.summary-planes__title','main h1','h1']));const company=fieldText(firstVisible(document,['a.company-info__name[href*="company"]','a[href*="companydetail"]','[data-company-name]']));return fixedResult(job,company,bodyText(description));}
  function extractBySite(){const host=location.hostname;if(host==='jobs.51job.com')return extract51Job();if(host==='www.liepin.com')return extractLiepin();if(host==='www.shixiseng.com')return extractShixiseng();if(host==='www.zhaopin.com')return extractZhaopin();return null;}
  function extractJobDescription(){const siteResult=extractBySite();if(siteResult!==null)return siteResult;const h=findDescriptionHeading();if(!h)return '';const c=findDescriptionContainer(h);if(!c)return '';const body=formatDescriptionText(extractNodesAfterHeading(h,c)).replace(/^(?:岗位职责|职位描述)\s*[：:]\s*/,'');if(body.length<20||body.length>15000)return '';const scope=findDetailScope(h),jobName=findJobName(h,scope),companyName=findCompanyName(h,scope);return `岗位名字：${jobName||'未识别'}\n公司名字：${companyName||'未识别'}\n岗位职责：${body}`;}
  function simpleHash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16);}
  function setButtonState(text,disabled=false){if(button){button.textContent=text;button.disabled=disabled;}}
  function runExtraction(){extracting=true;try{const text=extractJobDescription(),hash=text?simpleHash(text):'';if(hash!==currentHash){currentJobDescription=text;currentHash=hash;}setButtonState(text?'复制职位描述':'未找到职位描述');}catch(_){currentJobDescription='';currentHash='';setButtonState('未找到职位描述');}finally{extracting=false;}}
  function scheduleExtraction(){currentJobDescription='';currentHash='';setButtonState('正在识别…',true);clearTimeout(timer);timer=setTimeout(runExtraction,300);}
  async function copyWithClipboardApi(text){if(!navigator.clipboard?.writeText)throw Error('unavailable');await navigator.clipboard.writeText(text);}
  async function copyWithTextareaFallback(text){const active=document.activeElement,sel=document.getSelection(),ranges=[];if(sel)for(let i=0;i<sel.rangeCount;i++)ranges.push(sel.getRangeAt(i).cloneRange());const a=document.createElement('textarea');a.value=text;a.readOnly=true;Object.assign(a.style,{position:'fixed',left:'-9999px',top:'0',opacity:'0'});document.documentElement.append(a);try{a.focus({preventScroll:true});a.select();if(!document.execCommand('copy'))throw Error('failed');}finally{a.remove();active?.focus?.({preventScroll:true});if(sel){sel.removeAllRanges();ranges.forEach(r=>sel.addRange(r));}}}
  function copyWithOffscreenFallback(text){return new Promise((resolve,reject)=>chrome.runtime.sendMessage({type:'copy-via-offscreen',text},r=>{if(chrome.runtime.lastError)reject(Error(chrome.runtime.lastError.message));else r?.success?resolve():reject(Error(r?.error||'failed'));}));}
  async function copyCurrentDescription(e){e.preventDefault();e.stopImmediatePropagation();clearTimeout(restoreTimer);if(extracting||!currentJobDescription){setButtonState('未找到职位描述');return;}setButtonState('正在识别…',true);try{try{await copyWithClipboardApi(currentJobDescription);}catch(_){try{await copyWithTextareaFallback(currentJobDescription);}catch(_){await copyWithOffscreenFallback(currentJobDescription);}}setButtonState('已复制');}catch(_){setButtonState('复制失败');}restoreTimer=setTimeout(()=>setButtonState('复制职位描述'),1500);}
  function createFloatingButton(){document.getElementById(ID)?.remove();const host=document.createElement('div');host.id=ID;Object.assign(host.style,{all:'initial',position:'fixed',right:'20px',top:'50%',transform:'translateY(-50%)',zIndex:'2147483647'});const shadow=host.attachShadow({mode:'closed'}),style=document.createElement('style');style.textContent='button{min-width:132px;padding:11px 16px;border:0;border-radius:8px;background:#00a6a7;color:#fff;font:600 14px/1.4 system-ui;box-shadow:0 4px 16px #0003;cursor:pointer}button:hover:not(:disabled){background:#008f90}button:disabled{cursor:default;opacity:.78}';button=document.createElement('button');button.type='button';button.textContent='正在识别…';button.addEventListener('click',copyCurrentDescription,true);shadow.append(style,button);document.documentElement.append(host);}
  createFloatingButton();new MutationObserver(scheduleExtraction).observe(document.documentElement,{subtree:true,childList:true,characterData:true});
  for(const name of ['pushState','replaceState']){const original=history[name];history[name]=function(...args){const result=original.apply(this,args);scheduleExtraction();return result;};}
  addEventListener('popstate',scheduleExtraction);addEventListener('hashchange',scheduleExtraction);setInterval(()=>{if(location.href!==lastHref){lastHref=location.href;scheduleExtraction();}if(!document.getElementById(ID)){createFloatingButton();scheduleExtraction();}},500);scheduleExtraction();
})();
