/* Views, reference rendering and labs. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const h=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const n=x=>Math.round(x).toLocaleString("en-US");
const money=x=>x>0&&x<0.0001?"under $0.0001":x<0.01?"$"+x.toFixed(4):x<100?"$"+x.toFixed(2):"$"+n(x);
const M=window.SIM_MODELS;
const src=k=>{const s=window.SRC[k];return s?'<a href="'+s[1]+'">'+h(s[0])+"</a>":""};

/* ---------- views ---------- */
const VIEWS=["basics","simulator","extend","controls","mixups","labs"];
function show(v){if(VIEWS.indexOf(v)<0)v="basics";
 VIEWS.forEach(k=>{$("v-"+k).classList.toggle("on",k===v);const b=document.querySelector('[data-view="'+k+'"]');if(k===v)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}
function go(v){try{history.replaceState(null,"","#"+v)}catch(e){}show(v);window.scrollTo(0,0)}

/* ---------- controls reference ---------- */
let group="All";
function renderRef(){
 const q=$("ref-q").value.trim().toLowerCase(),groups=[];
 window.REF.forEach(r=>{if(groups.indexOf(r.g)<0)groups.push(r.g)});
 $("ref-groups").innerHTML=["All"].concat(groups).map(g=>'<button class="pill" data-g="'+h(g)+'" aria-pressed="'+(g===group)+'">'+h(g)+"</button>").join("");
 let out="",last="",count=0;
 window.REF.forEach(r=>{
  if(group!=="All"&&r.g!==group)return;
  if(q&&(r.n+" "+r.w+" "+r.wh+" "+r.tr+" "+r.ch).toLowerCase().indexOf(q)<0)return;
  if(r.g!==last){out+='<div class="g">'+h(r.g)+"</div>";last=r.g}
  count++;
  out+="<details"+(q?" open":"")+"><summary><b>"+h(r.n)+"</b><span>"+h(r.w)+"</span></summary><dl><dt>Where you find it</dt><dd>"+h(r.wh)+"</dd><dt>Default</dt><dd>"+h(r.d)+"</dd><dt>When to change it</dt><dd>"+h(r.ch)+'</dd><dt>Common mistake</dt><dd class="trap">'+h(r.tr)+"</dd><dt>Documentation</dt><dd>"+src(r.s)+"</dd></dl></details>";
 });
 $("ref-list").innerHTML=out||'<p class="lead">Nothing matches. Try a shorter word.</p>';
 $("ref-count").textContent=count+" of "+window.REF.length+" controls";
}

/* ---------- mix-ups ---------- */
function renderMix(){
 $("mix-list").innerHTML=window.MIX.map(m=>'<div class="mixc"><h3>'+h(m.t)+"</h3><dl>"+m.i.map(x=>"<div><dt>"+h(x[0])+"</dt><dd>"+h(x[1])+"</dd></div>").join("")+'</dl><p class="rule"><b>Rule of thumb.</b> '+h(m.r)+"</p></div>").join("");
 $("need-sel").innerHTML=window.NEEDS.map((x,i)=>'<option value="'+i+'">'+h(x[0])+"</option>").join("");
 need();
}
function need(){const x=window.NEEDS[+$("need-sel").value||0];$("need-ans").innerHTML="<b>"+h(x[1])+"</b><p>"+h(x[2])+'</p><p class="not">'+h(x[3])+"</p>"}

/* ---------- lab 1: tokens ---------- */
function labTokens(){
 const t=$("tk-text").value,ch=t.length,words=(t.trim().match(/\S+/g)||[]).length,cur=Math.round(ch/2.7),old=Math.round(ch/3.5);
 $("tk-out").innerHTML='<div class="tiles num"><div class="tile"><b>'+n(ch)+"</b><span>characters</span></div><div class=\"tile\"><b>"+n(words)+"</b><span>words</span></div><div class=\"tile\"><b>~"+n(cur)+"</b><span>tokens on current models</span></div><div class=\"tile\"><b>~"+n(old)+"</b><span>tokens on older models</span></div></div>"
 +'<div class="tiles num" style="margin-top:8px">'+["fable","opus","sonnet","haiku"].map(k=>'<div class="tile"><b>'+money(cur*M[k].i/1e6)+"</b><span>to send once to "+M[k].l+"</span></div>").join("")+"</div>"
 +'<p class="assume">It would fill '+(cur/1e6*100).toFixed(3)+"% of a 1M window, and about "+n(1e6/Math.max(cur,1))+" copies would fit. Estimates only: Anthropic says older models averaged about 3.5 English characters per token and current models produce about 30% more tokens for the same text, which works out near 2.7. Code, numbers and other languages differ. The API has an exact token counter.</p>";
}

/* ---------- lab 2: startup context ---------- */
function labStart(){
 const v=id=>+$(id).value,ts=$("st-ts").checked,mem=$("st-mem").checked,m=M[$("st-model").value];
 ["st-proj","st-user","st-skills","st-mcp","st-agents"].forEach(id=>{$(id+"-v").textContent=$(id).value});
 const parts=[["System prompt",4200,"#5b6ee1"],["Environment info",280,"#8f98a8"],["Project CLAUDE.md",v("st-proj")*9,"#0f9d8f"],["Your CLAUDE.md",v("st-user")*9,"#78b854"],["Auto memory",mem?680:0,"#3fa9dd"],["Skill descriptions",v("st-skills")*100,"#a678d6"],["MCP tools",v("st-mcp")*(ts?24:11000),"#d6893c"],["Custom subagent descriptions",v("st-agents")*150,"#c4623a"]];
 const tot=parts.reduce((a,p)=>a+p[1],0),max=Math.max(tot,20000);
 const warn=[];
 if(v("st-proj")>200)warn.push("Project CLAUDE.md is over the 200 lines Anthropic recommends. Longer files cost more and are followed less reliably.");
 if(!ts&&v("st-mcp")>0)warn.push("With tool search off, every tool description from every server loads up front.");
 if(v("st-agents")*150>15000)warn.push("Claude Code warns at startup when subagent descriptions pass 15,000 tokens.");
 if(tot>180000)warn.push("Past about 180K of fixed context, Claude Code raises its compaction window because the default would leave too little room.");
 $("st-out").innerHTML='<div class="big num">'+n(tot)+' <small>tokens before you type</small></div><div class="bar" style="margin:10px 0 4px">'+parts.map(p=>p[1]?'<i style="width:'+(p[1]/max*100)+"%;background:"+p[2]+'" title="'+h(p[0])+'"></i>':"").join("")+'</div><ul class="legend num">'+parts.map(p=>'<li class="'+(p[1]?"":"z")+'"><i style="background:'+p[2]+'"></i><span>'+p[0]+"</span><span>"+n(p[1])+"</span></li>").join("")+"</ul>"
 +'<div class="tiles num" style="margin-top:10px"><div class="tile"><b>'+(tot/1e4).toFixed(2)+"%</b><span>of a 1M window</span></div><div class=\"tile\"><b>"+money(tot*m.i/1e6)+"</b><span>per request, uncached</span></div><div class=\"tile\"><b>"+money(tot*m.i*m.r/1e6)+"</b><span>per request, from cache</span></div><div class=\"tile\"><b>"+money(tot*m.i*m.r/1e6*200)+"</b><span>over a 200-request day, cached</span></div></div>"
 +(warn.length?'<ul class="notes">'+warn.map(w=>'<li class="w">'+h(w)+"</li>").join("")+"</ul>":"")
 +'<p class="assume">Assumptions: 4,200 and 280 are Anthropic\'s illustrative figures. About 9 tokens per CLAUDE.md line and 150 per subagent description are estimates made for this page. Skills use Anthropic\'s figure of about 100 tokens each. MCP uses about 24 tokens of names per server with tool search on, and 11,000 per server with it off (from Anthropic\'s 55K for five servers).</p>';
}

/* ---------- lab 3: permission rules ---------- */
const READONLY=["ls","cat","echo","pwd","head","tail","grep","find","wc","which","diff","stat","du","cd"];
const FILECMD=["mkdir","touch","rm","rmdir","mv","cp","sed"];
const splitCmd=c=>c.split(/&&|\|\||;|\|&|\||&|\n/).map(s=>s.trim()).filter(Boolean);
function ruleMatch(rule,cmd){
 const m=rule.trim().match(/^Bash\((.*)\)$/);if(!m)return false;
 let p=m[1].trim();if(p==="*"||p==="")return true;
 if(/:\*$/.test(p))p=p.slice(0,-2)+" *";
 if(/ \*$/.test(p)){const pre=p.slice(0,-2);return cmd===pre||cmd.indexOf(pre+" ")===0}
 if(p.indexOf("*")>=0)return new RegExp("^"+p.replace(/[.+?^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$").test(cmd);
 return cmd===p;
}
const lines=id=>$(id).value.split("\n").map(s=>s.trim()).filter(Boolean);
const firstMatch=(rules,cmd)=>rules.find(r=>ruleMatch(r,cmd));
const isRead=c=>READONLY.indexOf(c.split(/\s+/)[0])>=0||/^git (status|log|diff|show|branch)\b/.test(c);
const risky=c=>/curl[^|]*\|\s*(ba|z)?sh/.test(c)?"piping a download into a shell":/git push .*(--force|-f)\b/.test(c)?"a force push":/terraform destroy/.test(c)?"destroying infrastructure":/(deploy|migrate).*prod/.test(c)?"a production deploy or migration":"";
function evaluate(cmd,mode,allow,ask,deny){
 const parts=splitCmd(cmd),why=[];let asks=false,blocked=false;
 if(!parts.length)return{v:"",why:[]};
 if(parts.length>1)why.push("This is "+parts.length+" commands joined together. Each one is checked on its own, so a rule for the first does not cover the rest.");
 for(const p of parts){const d=firstMatch(deny,p);if(d)return{v:"Denied",cls:"no",why:why.concat(["\""+p+"\" matches the deny rule "+d+". Deny is checked first and wins in every mode, including Bypass."])}}
 if(mode==="auto"){const r=risky(cmd);if(r)return{v:"Blocked by the classifier",cls:"no",why:why.concat(["Auto mode blocks "+r+" by default. After 3 blocks in a row it pauses and asks you."])}}
 parts.forEach(p=>{
  const a=firstMatch(ask,p),al=firstMatch(allow,p),first=p.split(/\s+/)[0];
  if(mode==="bypass"){why.push("\""+p+"\" runs: Bypass skips prompts. Only deny rules still apply.");return}
  if(a){asks=true;why.push("\""+p+"\" matches the ask rule "+a+". Ask is checked before allow.");return}
  if(al){why.push("\""+p+"\" matches the allow rule "+al+".");return}
  if(isRead(p)){why.push("\""+p+"\" is in the built-in read-only set, which never prompts.");return}
  if(mode==="manual"){asks=true;why.push("\""+p+"\" has no rule, and Manual asks before shell commands.")}
  else if(mode==="acceptEdits"){if(FILECMD.indexOf(first)>=0)why.push("\""+p+"\" is a basic file command, which Accept edits runs inside the working folder.");else{asks=true;why.push("\""+p+"\" has no rule. Accept edits covers file edits and basic file commands only.")}}
  else if(mode==="plan"){blocked=true;why.push("\""+p+"\" is not read-only, so Plan mode does not run it.")}
  else if(mode==="auto")why.push("\""+p+"\" has no rule. The classifier reviews it and lets routine commands through.");
  else if(mode==="dontAsk"){asks=true;why.push("\""+p+"\" would need a prompt.")}
 });
 if(blocked)return{v:"Not run in Plan mode",cls:"no",why:why};
 if(asks)return mode==="dontAsk"?{v:"Denied",cls:"no",why:why.concat(["Don't ask mode denies anything that would have prompted. This is the mode for unattended scripts."])}:{v:"Asks you first",cls:"pend",why:why};
 return{v:"Runs without asking",cls:"ok",why:why};
}
function labRules(){
 const r=evaluate($("rl-cmd").value.trim(),$("rl-mode").value,lines("rl-allow"),lines("rl-ask"),lines("rl-deny"));
 const bad=lines("rl-allow").concat(lines("rl-ask"),lines("rl-deny")).filter(x=>!/^Bash\(.*\)$/.test(x));
 $("rl-out").innerHTML=r.v?'<span class="badge '+r.cls+'">Result</span><b>'+h(r.v)+"</b><ul>"+r.why.map(w=>"<li>"+h(w)+"</li>").join("")+"</ul>"+(bad.length?'<p class="assume">Ignored here (this lab tests Bash rules only): '+h(bad.join(", "))+"</p>":""):"<b>Type a command</b>";
}

/* ---------- lab 4: session cost ---------- */
function labCost(){
 const m=M[$("cs-model").value],B=+$("cs-base").value||0,A=+$("cs-add").value||0,N=Math.max(1,Math.min(500,+$("cs-turns").value||1));
 const run=clearAt=>{let ctx=B,c=0,nc=0,proc=0,peak=B;
  for(let k=1;k<=N;k++){if(clearAt&&k===clearAt+1)ctx=B;const ni=A*.7,no=A*.3;nc+=((ctx+ni)*m.i+no*m.o)/1e6;c+=(ctx*m.i*m.r+ni*m.i*1.25+no*m.o)/1e6;proc+=ctx+A;ctx+=A;peak=Math.max(peak,ctx)}
  return{c:c,nc:nc,proc:proc,peak:peak}};
 const a=run(0),b=run(Math.floor(N/2)),mx=Math.max(a.proc,1);
 const row=(t,r)=>"<tr><td><b>"+t+'</b><div class="bar" style="height:10px;margin-top:5px"><i style="width:'+(r.proc/mx*100)+'%;background:#5b6ee1"></i></div></td><td class="num">'+n(r.peak)+'</td><td class="num">'+n(r.proc)+'</td><td class="num">'+money(r.c)+'</td><td class="num">'+money(r.nc)+"</td></tr>";
 $("cs-out").innerHTML='<div class="tw"><table style="min-width:460px"><tr><th>How you work</th><th>Largest context</th><th>Tokens processed</th><th>Cost, cached</th><th>Cost, uncached</th></tr>'+row("One session for all "+N+" turns",a)+row("/clear halfway through",b)+"</table></div>"
 +'<p class="assume">Clearing halfway processes '+Math.round((1-b.proc/a.proc)*100)+"% fewer tokens here. \"Tokens processed\" is what subscription usage limits track; the dollar figures are API list prices. Simplified: each turn adds the same amount, 70% of it input and 30% output, and the cache never expires. A pause longer than the cache lifetime makes the next message reprocess everything at the uncached rate."+(a.peak>367000?" This session would cross the 367K auto-compaction point, which this calculation leaves out.":"")+"</p>";
}

/* ---------- lab 5: scripted run ---------- */
function labHead(){
 const tools=[];if($("hl-read").checked)tools.push("Read");if($("hl-edit").checked)tools.push("Edit");if($("hl-git").checked)tools.push("Bash(git add *)","Bash(git commit *)");if($("hl-test").checked)tools.push("Bash(npm test *)");if($("hl-bash").checked)tools.push("Bash");
 const mode=$("hl-mode").value,turns=$("hl-turns").value,budget=$("hl-budget").value,notes=[];
 let cmd="claude"+($("hl-bare").checked?" --bare":"")+' -p "'+($("hl-prompt").value||"...").replace(/"/g,'\\"')+'"';
 if(tools.length)cmd+=' \\\n  --allowedTools "'+tools.join(",")+'"';
 if(mode!=="default")cmd+=" \\\n  --permission-mode "+mode;
 if(turns)cmd+=" \\\n  --max-turns "+turns;
 if(budget)cmd+=" \\\n  --max-budget-usd "+budget;
 if($("hl-json").checked)cmd+=" \\\n  --output-format json";
 const N=(t,w)=>notes.push([t,w]);
 if(!tools.length&&(mode==="default"||mode==="dontAsk"))N("No tools are pre-allowed, and nobody is there to answer a prompt, so every edit and command will be denied. Claude can only read and reply.",1);
 if(mode==="default")N("Scripted runs start in Manual mode. Anything outside --allowedTools is denied.");
 if(mode==="dontAsk")N("Don't ask: only what you listed runs; everything else is denied without waiting. The safest choice for unattended runs.");
 if(mode==="acceptEdits")N("Accept edits: file edits in the working folder run without being listed. Shell commands still need to be allowed.");
 if(mode==="auto")N("Auto: the classifier decides. Convenient, but less predictable than an explicit list.");
 if($("hl-bash").checked)N("Bash with no pattern allows any shell command. Prefer narrow patterns such as Bash(git commit *).",1);
 if(!turns&&!budget)N("No stop condition. Add --max-turns or --max-budget-usd so a stuck run ends on its own.",1);
 if($("hl-bare").checked)N("--bare skips CLAUDE.md, hooks, skills, MCP servers and memory, and needs an API key in ANTHROPIC_API_KEY. Runs behave the same on every machine.");
 else N("Without --bare, the run loads the project's CLAUDE.md, hooks and MCP servers, with no trust dialog.");
 if($("hl-json").checked)N("JSON output includes the result text, a session id you can pass to --resume, and the cost in dollars.");
 $("hl-out").innerHTML='<div class="cmd">'+h(cmd)+'</div><ul class="notes">'+notes.map(x=>'<li class="'+(x[1]?"w":"")+'">'+h(x[0])+"</li>").join("")+"</ul>";
}

function init(){
 document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
 document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
 window.addEventListener("hashchange",()=>show(location.hash.slice(1)));
 show(location.hash.slice(1));
 $("ref-q").addEventListener("input",renderRef);
 $("ref-groups").addEventListener("click",e=>{const b=e.target.closest("[data-g]");if(b){group=b.dataset.g;renderRef()}});
 renderRef();renderMix();$("need-sel").addEventListener("change",need);
 const opt=["fable","opus","sonnet","haiku"].map(k=>'<option value="'+k+'"'+(k==="sonnet"?" selected":"")+">"+M[k].l+"</option>").join("");
 $("st-model").innerHTML=opt;$("cs-model").innerHTML=opt;
 [["lab-tokens",labTokens],["lab-start",labStart],["lab-rules",labRules],["lab-cost",labCost],["lab-head",labHead]].forEach(x=>{const el=$(x[0]);el.addEventListener("input",x[1]);el.addEventListener("change",x[1]);x[1]()});
 $("rl-presets").addEventListener("click",e=>{const b=e.target.closest("button");if(b){$("rl-cmd").value=b.textContent;labRules()}});
}
window.LABS={init:init,_t:{evaluate:evaluate,ruleMatch:ruleMatch}};
})();
