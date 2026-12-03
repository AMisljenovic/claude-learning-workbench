/* Simulator engine and scenarios. Token counts are illustrative. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const h=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const n=x=>Math.round(x).toLocaleString("en-US");
const money=x=>x<1?"$"+x.toFixed(4):"$"+x.toFixed(2);

const CATS=[
 {k:"sys",l:"System prompt",c:"#5b6ee1",base:4200,g:"Loaded before you type"},
 {k:"projmd",l:"Project CLAUDE.md",c:"#0f9d8f",base:1800},
 {k:"automem",l:"Auto memory",c:"#3fa9dd",base:680},
 {k:"skills",l:"Skill descriptions",c:"#a678d6",base:450},
 {k:"usermd",l:"User CLAUDE.md",c:"#78b854",base:320},
 {k:"env",l:"Environment info",c:"#8f98a8",base:280},
 {k:"mcp",l:"MCP tool names (schemas deferred)",c:"#d6893c",base:120},
 {k:"msgs",l:"Your messages",c:"#de5f7c",base:0,g:"Added by the conversation"},
 {k:"files",l:"File reads",c:"#dcb234",base:0},
 {k:"tools",l:"Tool results and hook output",c:"#c4623a",base:0},
 {k:"out",l:"Claude's analysis and replies",c:"#3f8f6a",base:0},
 {k:"summary",l:"Compaction summary",c:"#7d6bd0",base:0}
];
const MODELS={fable:{l:"Fable 5.2",i:8,o:40,r:.025},opus:{l:"Opus 5.5",i:4,o:20,r:.05},sonnet:{l:"Sonnet 5.5",i:2,o:10,r:.05},haiku:{l:"Haiku 5.5",i:.1,o:.5,r:.1}};
const MODES={
 manual:{l:"Manual",t:"⏸ manual mode on",d:"Reads and a fixed set of read-only commands. Asks before edits and shell commands."},
 acceptEdits:{l:"Accept edits",t:"⏵⏵ accept edits on",d:"Reads and file edits inside the working folder. Still asks before most shell commands."},
 plan:{l:"Plan",t:"⏸ plan mode on",d:"Reads only. Edits are blocked until you approve the plan."},
 auto:{l:"Auto",t:"⏵⏵ auto mode on",d:"Everything, with a separate classifier reviewing each action. The starting mode."},
 bypass:{l:"Bypass permissions",t:"⏵⏵ bypass permissions on",d:"Everything. Deny rules still apply. For isolated environments only."}
};
const CYCLE=["manual","acceptEdits","plan","auto"];
const EFFORT=["low","medium","high","xhigh","max"];
window.SIM_MODELS=MODELS;

let S=null,pendingCb=null,surface="terminal";
const SCN={},ORDER=["bug","setup","plan","mcp","chat"];
const sc=()=>SCN[S.scn];
const label=k=>(sc().labels&&sc().labels[k])||CATS.find(c=>c.k===k).l;
const total=()=>CATS.reduce((t,c)=>t+S.ctx[c.k],0);
const baseline=()=>CATS.reduce((t,c)=>t+S.base[c.k],0);

function newSession(id){
 const s=SCN[id],base={};
 CATS.forEach(c=>base[c.k]=(s.base&&s.base[c.k]!==undefined)?s.base[c.k]:c.base);
 S={scn:id,mode:s.mode||"auto",model:(S&&S.model)||"sonnet",effort:"high",step:0,base:base,ctx:Object.assign({},base),log:[],pending:null,rules:[],sub:null,cost:{c:0,nc:0,proc:0},scale:"zoom",snaps:[],edit:"none",bg:"None",v:{}};
 pendingCb=null;
 const b=baseline(),m=MODELS[S.model];
 S.cost.nc+=b*m.i/1e6;S.cost.c+=b*m.i*1.25/1e6;S.cost.proc+=b;
 ev("banner");
 if(s.surface)surface=s.surface;
}
function ev(type,text,o){const e=o||{};e.type=type;e.text=text;S.log.push(e)}
const U=(text,tok)=>ev("user",text,{tok:tok});
const C=(text,tok)=>ev("claude",text,{tok:tok});
const Y=text=>ev("sys",text);
const T=(name,arg,tok,detail)=>ev("tool",null,{name:name,arg:arg,tok:tok,detail:detail});
function bill(ni,no){const m=MODELS[S.model],before=total();
 S.cost.nc+=((before+ni)*m.i+no*m.o)/1e6;
 S.cost.c+=(before*m.i*m.r+ni*m.i*1.25+no*m.o)/1e6;
 S.cost.proc+=before+ni+no}
/* one model turn: items are [category, tokens, isOutput] */
function turn(items){let ni=0,no=0;items.forEach(x=>{if(x[2])no+=x[1];else ni+=x[1]});bill(ni,no);items.forEach(x=>{S.ctx[x[0]]+=x[1]})}
function snap(){S.snaps.push(JSON.stringify({ctx:S.ctx,base:S.base,len:S.log.length,step:S.step,edit:S.edit,rules:S.rules,sub:S.sub,bg:S.bg,v:S.v,mode:S.mode}))}
const next=()=>{S.step++};
function ask(spec,cb){S.pending=spec;pendingCb=cb}
function resolve(i){const cb=pendingCb,p=S.pending;if(!p)return;S.pending=null;pendingCb=null;if(p.isEdit)S.edit=S.v.prevEdit||"none";if(cb)cb(i);render()}

/* permission-aware helpers */
function edits(file,diff,apply,side){
 if(S.mode==="plan"){Y("Plan mode only reads. Edits are blocked until you approve a plan or switch mode.");return}
 if(S.mode==="manual"){
  if(!side){S.v.prevEdit=S.edit;S.edit="pending"}
  ask({title:"Edit file: "+file,pre:diff,opts:["Yes","Yes, allow all edits during this session","No"],hint:"Option wording approximated. In VS Code and the desktop app you review this as a diff.",isEdit:!side},i=>{
   if(i===2){C("Edit rejected. Nothing changed. Press the step button to see the proposal again, or tell me what you want instead.");return}
   if(i===1){S.mode="acceptEdits";Y("Switched to accept edits for this session.")}
   if(!side)S.edit="applied";apply()});
  return}
 if(S.mode==="auto")Y("Auto mode: a classifier reviewed these edits and let them through without asking.");
 if(!side)S.edit="applied";apply();
}
function bash(cmd,run){
 const rule=cmd.split(" ").slice(0,2).join(" ")+" *";
 if(S.mode==="plan"){Y("Plan mode only reads. Switch to another mode to run this command.");return}
 if((S.mode==="manual"||S.mode==="acceptEdits")&&S.rules.indexOf(rule)<0){
  ask({title:"Bash command",pre:cmd,body:"This command requires approval",opts:["Yes","Yes, and don't ask again for: "+rule,"Yes, and switch to auto mode","No"],hint:"Esc to cancel · Tab to amend"},i=>{
   if(i===3){C("Okay, I won't run that. Tell me what to do instead, or press the step button to be asked again.");return}
   if(i===1){S.rules.push(rule);Y("Rule saved to .claude/settings.local.json: Bash("+rule+")\nIt covers this command, but not a chained one such as "+cmd+" && rm -rf dist.")}
   if(i===2){S.mode="auto";Y("Switched to auto mode.")}
   run()});
  return}
 if(S.mode==="auto")Y("Auto mode: a routine command, so the classifier allowed it.");
 else if(S.rules.indexOf(rule)>=0)Y("Allowed by your rule Bash("+rule+"). No prompt.");
 run();
}
function planGate(then){
 ask({title:"Ready to code? Review the plan above",opts:["Yes, and use auto mode","Yes, manually approve edits","No, keep planning"],hint:"Ctrl+G opens the plan in your editor. In VS Code the plan opens as a Markdown document you can comment on."},i=>{
  if(i===2){C("Staying in plan mode. Tell me what to change in the plan, then press the step button.");return}
  S.mode=i===0?"auto":"manual";Y("Plan approved. Mode is now "+MODES[S.mode].l+".");then()});
}
function subagent(name,used,back,lines){
 ev("sub","Agent: "+name+", in its own context window\n  "+lines.join("\n  ")+"\n  "+n(used)+" tokens spent there. Only the summary comes back.",{tok:back});
 turn([["tools",back]]);S.sub={used:used,back:back};S.bg=name+" finished";
}

/* shared commands */
function doCompact(focus,auto){
 const before=total(),conv=before-baseline();
 if(conv<3000){Y("There is very little conversation to compact yet.");return}
 let sum,files;
 if(before===22225&&S.scn==="bug"){sum=2400;files=6845}else{sum=Math.min(6000,Math.round(conv*.17));files=Math.min(18000,S.ctx.files,Math.round(conv*.45))}
 bill(0,sum);
 S.ctx=Object.assign({},S.base);S.ctx.summary=sum;S.ctx.files=files;
 Y((auto?"Auto-compact ran. ":"Conversation compacted"+(focus?" with focus: "+focus:"")+". ")+n(before)+" → "+n(total())+" tokens\n  Kept in the summary: your requests and key code snippets\n  Reloaded from disk: CLAUDE.md files, auto memory, skill descriptions\n  Re-read: up to five recently touched files\n  May be lost: detailed instructions from early in the conversation");
}
function doClear(){
 S.ctx=Object.assign({},S.base);S.log=[];ev("banner");S.sub=null;
 Y("New conversation. Context is back to the startup baseline of "+n(baseline())+" tokens.\nThe previous conversation is still available through /resume. Clearing costs nothing; /compact is itself a large request.");
}
function doRewind(){
 if(!S.snaps.length){Y("No checkpoints yet.");return}
 ask({title:"Rewind",body:"Previous checkpoint: before your last step",opts:["Restore code and conversation","Restore conversation","Restore code","Summarize from here","Summarize up to here","Never mind"]},i=>{
  if(i===5){Y("Rewind cancelled.");return}
  if(i===3||i===4){doCompact();return}
  const s=JSON.parse(S.snaps.pop());
  if(i===0||i===2)S.edit=s.edit;
  if(i===0||i===1){S.ctx=s.ctx;S.base=s.base;S.log=S.log.slice(0,s.len);S.step=s.step;S.rules=s.rules;S.sub=s.sub;S.bg=s.bg;S.v=s.v;S.mode=s.mode}
  Y(["Restored code and conversation to the previous checkpoint.","Restored the conversation. Files on disk were left as they are.","Restored the code. The conversation was left as it is."][i]+"\nCheckpoints track Claude's file edits only, not changes made by shell commands.")});
}

/* ---------- scenario 1: fix a bug ---------- */
function bugPrompt(kind,text){
 const vague=kind==="vague";
 U(text||(vague?"fix the login bug":"users report login fails after the session times out. look at token refresh in src/auth/, write a failing test that reproduces it, then fix it"),vague?40:150);
 const items=[["msgs",vague?40:150]];
 if(vague){C("\"Login bug\" could be several things, so I'll look around first.");T("Read","src/routes/login.ts",1700,"Not the cause. It still stays in context.");T("Read","src/ui/LoginForm.tsx",1600,"Not the cause either.");items.push(["files",3300])}
 T("Read","src/auth/session.ts",2400,"212 lines");T("Read","src/auth/refresh.ts",1800,"158 lines");
 T("Bash","grep -rn \"refreshToken\" src/",600,"Search runs through Bash; the matches enter context");T("Read","tests/auth.test.ts",1100,"96 lines");
 C("Found it. refresh() throws AuthError('expired') when the session has timed out, instead of renewing the token. I'll write a failing test for that case, then change refresh() to renew.",900);
 items.push(["files",5300],["tools",600],["out",900,true]);turn(items);next();
}
function bugApply(){
 T("Edit","src/auth/refresh.ts",600,"Exact string replacement, 3 lines changed");T("Hook","PostToolUse: prettier --write",100,"Hook output enters context only when the hook returns text");
 T("Edit","tests/auth.test.ts",400,"Added: renews token after session timeout");T("Hook","PostToolUse: prettier --write",100);
 turn([["tools",1200]]);next();
}
const BUGDIFF="-     throw new AuthError('expired');\n+     const token = await store.renew(session.refreshToken);\n+     return session.update(token);";
function bugEdit(){
 if(S.mode==="plan"){C("Plan\n1. Add a test: refresh after session timeout returns a new token.\n2. Change refresh() to call store.renew() instead of throwing.\n3. Run npm test -- auth.",0);planGate(()=>edits("src/auth/refresh.ts",BUGDIFF,bugApply));return}
 edits("src/auth/refresh.ts",BUGDIFF,bugApply);
}
function bugTest1(){bash("npm test -- auth",()=>{
 T("Bash","npm test -- auth",1200,"13 passed, 1 failed: renews token after session timeout");T("Read","src/auth/tokenStore.ts",2200,"188 lines");
 C("The new test still fails because tokenStore.renew() rejects sessions older than the timeout. I've adjusted the check so renewal is allowed for a timed-out session with a valid refresh token.",805);
 turn([["tools",1200],["files",2200],["out",805,true]]);next()})}
function bugTest2(){
 if(!S.v.followed){U("Also cover the case where the refresh token itself has expired.",100);turn([["msgs",100]]);S.v.followed=1}
 bash("npm test -- auth",()=>{T("Bash","npm test -- auth",800,"15 passed, 0 failed");
 C("Done. refresh() now renews an expired session, and returns a clear AuthError when the refresh token has expired too. Two new tests cover both cases, and the auth suite passes: 15 of 15.",700);
 turn([["tools",800],["out",700,true]]);next()})}
function longDay(){
 const m=MODELS[S.model];
 S.cost.nc+=(60*187000*m.i+50000*m.o)/1e6;S.cost.c+=(60*187000*m.i*m.r+359500*m.i*1.25+50000*m.o)/1e6;S.cost.proc+=60*187000;
 S.ctx.files+=180000;S.ctx.tools+=120000;S.ctx.out+=50000;S.ctx.msgs+=9500;S.scale="win";
 Y("Fast-forward: a long working day. About 60 more turns of file reads, test runs and replies.\nContext is now "+n(total())+" tokens. A status line would read about 37%, because it measures against the full 1M window.");next();
}
const classify=t=>{let s=0;if(/(src\/|\.[jt]sx?\b|\.py\b|@\S)/i.test(t))s++;if(/(fail|error|when|after|timeout|times out|expected)/i.test(t))s++;if(/(test|verify|reproduc)/i.test(t))s++;return s>=2?"specific":"vague"};
SCN.bug={title:"Fix a bug",blurb:"Prompt, read, edit, test, review, compact, clear.",
 file:{name:"refresh.ts",old:["export async function refresh(session) {","  if (session.expired) {","    throw new AuthError('expired');","  }","  return session.token;","}"],neu:["export async function refresh(session) {","  if (session.expired) {","    const token = await store.renew(session.refreshToken);","    return session.update(token);","  }","  return session.token;","}"],del:[2],add:[2,3]},
 steps:[
 {t:"Say what Claude can't see",q:"What does it see?",p:"The session has started and 7,850 tokens are already loaded: system prompt, CLAUDE.md files, memory, skill descriptions. You have not typed anything yet. Send the request: pick one of the two prompts, or type your own in the surface.",w:"A vague prompt makes Claude explore to find out what you meant, and everything it reads stays in context.",a:[["Send the specific prompt",()=>bugPrompt("specific"),1],["Send \"fix the login bug\"",()=>bugPrompt("vague")]],free:t=>bugPrompt(classify(t),t)},
 {t:"Let Claude change the code",q:"What may it do?",p:"Claude has read the files and found the cause. What happens next depends on the permission mode. Change the mode first to compare: Manual asks, Accept edits and Auto apply, Plan refuses to edit and writes a plan.",w:"In the terminal, Shift+Tab cycles modes. In the desktop app and VS Code it is a selector under the prompt box.",a:[["Let Claude make the edit",bugEdit,1]]},
 {t:"Give Claude a check to run",q:"How do I know it worked?",p:"The edit is in place. Have Claude run the tests. Shell commands are a separate permission from edits, so Manual and Accept edits both ask here.",w:"\"Don't ask again for: npm test *\" saves an allow rule, which is how you cut prompts without giving up control.",a:[["Run the tests",bugTest1,1]]},
 {t:"Follow up in the same conversation",q:"What does it see?",p:"One test still failed, so Claude read another file and adjusted the fix. Send a follow-up and run the tests again. Each request resends the whole conversation, which is why the price meter keeps climbing even when little is added.",w:"Prompt caching makes the repeated part cheap. It does not make it smaller.",a:[["Send the follow-up and re-run tests",bugTest2,1]]},
 {t:"Delegate a review to a subagent",q:"How do I know it worked?",p:"The tests pass. Ask for a review in a fresh subagent. It works in its own context window and hands back only a summary.",w:"A fresh reviewer has not seen Claude's reasoning, so it does not inherit its blind spots. Its tokens still count toward usage.",a:[["Run the review subagent",()=>{U("Have a subagent review the change before I commit.",0);subagent("code review",9890,420,["It starts with none of this conversation. Claude hands it the task and the file paths.","Reads the diff, both auth files and the tests."]);C("Review summary: the fix is correct. One suggestion: log the renewal so support can trace it. No blocking issues.",0);next()},1]]},
 {t:"Compact the conversation",q:"What does it see?",p:"The session stands at 22,225 tokens. Run /compact to replace the conversation with a summary. Watch which categories shrink and which are reloaded from disk.",w:"Early detailed instructions can be lost in a summary. Rules that must survive belong in CLAUDE.md or a hook.",a:[["Run /compact",()=>{doCompact();next()},1]]},
 {t:"Clear between unrelated tasks",q:"What does it see?",p:"The bug is fixed. Before starting something unrelated, run /clear. Context drops to the startup baseline.",w:"After two failed corrections, clearing and writing a better prompt beats a third correction.",a:[["Run /clear",()=>{doClear();next()},1]]},
 {t:"See a long session fill the window",q:"What does it see?",p:"Real sessions grow far past this example. Fast-forward through a long day of work to see where Claude Code steps in on its own.",w:"The window is 1M tokens, but Claude Code compacts at about 367K by default.",a:[["Fast-forward a long day",longDay,1]]},
 {t:"Auto-compaction point reached",q:"What does it see?",p:"Context has crossed the red marker at 367K. Claude Code now compacts automatically, without being asked.",w:"Compacting on your own terms, with a focus, usually keeps more of what you care about than waiting for this.",a:[["Let auto-compact run",()=>{doCompact(null,true);next()},1]]},
 {t:"You've seen the whole loop",p:"Load, prompt, read, edit, verify, delegate, compact, clear. Run it again in a different permission mode or on another surface, try commands by hand (/context, /rewind, /btw, !ls, @src/auth/session.ts), or pick another scenario above.",w:"The three questions stay the same everywhere: what does it see, what may it do, how do I know it worked.",a:[]}
]};

/* ---------- scenario 2: first hour in a project ---------- */
const MDDIFF="+ # Commands\n+ pnpm test            run the test suite\n+ pnpm typecheck       tsc --noEmit\n+ # Conventions\n+ ... 300 more lines describing every folder";
SCN.setup={title:"First hour in a project",blurb:"Trust, /init, CLAUDE.md, memory, rules.",base:{projmd:0,automem:0},
 file:{name:"CLAUDE.md",old:["(no CLAUDE.md yet)"],neu:["# Commands","pnpm test         run the test suite","pnpm typecheck    tsc --noEmit","","# Conventions","API handlers return Result<T>, never throw","","# Gotchas","src/legacy/ is frozen. Do not edit."],del:[0],add:[0,1,2,3,4,5,6,7,8]},
 steps:[
 {t:"Decide whether to trust the folder",q:"What may it do?",p:"The first time you start Claude in a folder it asks whether you trust it. This project has no CLAUDE.md yet, so the startup context is smaller than usual: 5,370 tokens.",w:"Trusting a folder lets its checked-in settings add allow rules and run hooks. Say no for code you just downloaded and have not looked at.",a:[["Start Claude in this folder",()=>ask({title:"Do you trust the files in this folder?",pre:"~/projects/shop-api",body:"Project settings here can add allow rules and run hooks once trusted.",opts:["Yes, I trust this folder","No, exit"],hint:"Wording approximated. Trust is remembered per git repository."},i=>{if(i){Y("Claude Code exits without reading project settings. Press the step button to start again.");return}Y("Folder trusted. Project settings now apply.");next()}),1]]},
 {t:"Ask a question without any project instructions",q:"What does it see?",p:"Ask how to run the tests. With no CLAUDE.md, Claude has to find out by reading.",w:"Everything it reads to answer stays in the conversation, and it would rediscover the same facts in every new session.",a:[["Ask how to run the tests",()=>{U("what does this project do and how do I run the tests?",45);T("Read","README.md",1300,"140 lines");T("Read","package.json",500);T("Bash","ls src tests",150);T("Read","src/index.ts",1400,"118 lines");C("It's an order API built on Fastify. Tests run with pnpm test (vitest), and pnpm typecheck runs the compiler without emitting.",500);turn([["msgs",45],["files",3200],["tools",150],["out",500,true]]);next()},1]]},
 {t:"Draft a CLAUDE.md with /init",q:"What does it see?",p:"/init has Claude study the project and write a starter CLAUDE.md. It is a file edit, so the permission mode decides whether you are asked.",w:"/init is a starting point. The useful work is cutting it down afterward.",a:[["Run /init",()=>{U("/init",0);T("Read","tsconfig.json",300);T("Read",".github/workflows/ci.yml",400);turn([["files",700]]);edits("CLAUDE.md",MDDIFF,()=>{T("Write","CLAUDE.md",2900,"310 lines written");turn([["out",2900,true]]);S.v.md=2900;next()})},1]]},
 {t:"Cut it down to what Claude can't work out",q:"What does it see?",p:"The draft is 310 lines. CLAUDE.md is loaded in full into every request of every session, so each line has a running cost. Anthropic's guidance is to stay under 200 lines and keep only commands, conventions and gotchas.",w:"Folder-by-folder descriptions are things Claude can read from the code when it needs them.",a:[["Decide what to keep",()=>ask({title:"CLAUDE.md is 310 lines. What do you keep?",opts:["Trim to commands, conventions and gotchas (about 120 lines)","Keep all 310 lines"],hint:"A choice made for this simulation, not a real dialog."},i=>{S.v.md=i?2900:1100;S.edit="applied";Y(i?"Kept all 310 lines: about 2,900 tokens on every request from now on.":"Trimmed to about 120 lines: about 1,100 tokens on every request.");next()}),1]]},
 {t:"Tell Claude to remember something",q:"What does it see?",p:"Auto memory is a second, smaller store that Claude writes itself. Tell it a preference and it saves a note for future sessions.",w:"Auto memory lives on your machine. Things the whole team should follow belong in the project CLAUDE.md.",a:[["Say: remember that we use pnpm",()=>{U("remember that we use pnpm, never npm",20);Y("Saved 1 memory");C("Noted. I'll use pnpm for installs and scripts in this project.",40);turn([["msgs",20],["out",40,true]]);S.v.mem=60;next()},1]]},
 {t:"Add a rule that loads only where it applies",q:"What does it see?",p:"Test conventions matter only when Claude is working on tests. A path-scoped rule keeps them out of context the rest of the time.",w:"A rule file with a paths: line at the top loads when Claude touches a matching file, and not before.",a:[["Ask for a tests-only rule",()=>{U("add a rule that tests use vitest and no jest globals, and only load it when working in tests/",40);turn([["msgs",40]]);edits(".claude/rules/testing.md","+ ---\n+ paths: tests/**\n+ ---\n+ Tests use vitest. Import describe, it and expect explicitly. No jest globals.",()=>{T("Write",".claude/rules/testing.md",290,"Loads only for files under tests/");turn([["out",290,true]]);next()},true)},1]]},
 {t:"Start a new session and compare",q:"What does it see?",p:"Clear the conversation. The new session loads your CLAUDE.md and the saved memory before you type, and the same question gets answered without reading a single file.",w:"This is the trade: a fixed cost on every request, in exchange for not rediscovering the basics each time.",a:[["Run /clear and ask again",()=>{S.base.projmd=S.v.md||1100;S.base.automem=S.v.mem||60;doClear();U("how do I run the tests?",15);C("pnpm test. Use pnpm typecheck for a compile-only check.",40);turn([["msgs",15],["out",40,true]]);Y("No files read this time. In step 2 the same answer cost 3,350 tokens of reading.");next()},1]]},
 {t:"Watch the scoped rule load",q:"What does it see?",p:"Now have Claude open a test file. The tests-only rule enters context at that moment.",w:"/context all lists which instruction files are loaded right now.",a:[["Open a test file",()=>{U("look at tests/orders.test.ts and tell me what is missing",30);T("Read","tests/orders.test.ts",1100,"96 lines");T("Rule","testing.md loaded (path matched tests/**)",290);C("There is no test for an empty cart. I'd add one using an explicit vitest import, per the project rule.",120);turn([["msgs",30],["files",1100],["tools",290],["out",120,true]]);next()},1]]},
 {t:"Your project is set up",p:"You now have three layers: a short CLAUDE.md that loads always, a memory note Claude wrote, and a rule that loads on demand. Try /memory and /context, or pick another scenario.",w:"When Claude keeps missing a CLAUDE.md line however you word it, the line belongs in a hook or a deny rule instead.",a:[]}
]};

/* ---------- scenario 3: plan a bigger change ---------- */
SCN.plan={title:"Plan a bigger change",blurb:"Plan mode, questions, approval, review.",mode:"plan",
 file:{name:"rateLimit.ts",old:["(new file)"],neu:["export function rateLimit(opts) {","  return async (req, reply) => {","    const key = normalise(req.headers['x-api-key']);","    if (await bucket(key).exhausted()) {","      return reply.code(429).send();","    }","  };","}"],del:[0],add:[0,1,2,3,4,5,6,7]},
 steps:[
 {t:"Start in plan mode",q:"What may it do?",p:"For a change that touches several files, start in plan mode. Claude can read and research, and cannot edit. This scenario has switched the mode to Plan for you.",w:"Claude often sends a read-only Explore subagent to look around, so the search does not fill your conversation.",a:[["Send: /plan add rate limiting to the public API",()=>{S.mode="plan";U("/plan add rate limiting to the public API",30);subagent("Explore",14200,900,["Read-only search across src/routes, src/middleware and the config.","Found 14 public routes and an unused Redis client."]);T("Read","src/app.ts",1600,"131 lines");turn([["msgs",30],["files",1600]]);next()},1]],free:t=>{SCN.plan.steps[0].a[0][1]()}},
 {t:"Answer Claude's question",q:"What does it see?",p:"A good plan depends on a decision only you can make. Claude asks it as a multiple-choice question instead of guessing.",w:"If Claude guesses wrong here, every later step is built on the guess. Answering takes seconds.",a:[["See the question",()=>ask({title:"What should the limit be keyed on?",opts:["Per API key (Recommended)","Per IP address","Per user account"],hint:"A clarifying question from Claude. You can also type your own answer in the real product."},i=>{S.v.key=["API key","IP address","user account"][i];U("Limit per "+S.v.key+".",15);turn([["msgs",15]]);next()}),1]]},
 {t:"Review and approve the plan",q:"What may it do?",p:"Claude presents the plan. Nothing has been edited yet. Approving it also chooses the mode for the implementation.",w:"Read the plan for scope: which files, which tests, what is left out. Changing a plan is cheap; changing code is not.",a:[["Show the plan",()=>{C("Plan\n1. Add src/middleware/rateLimit.ts: token bucket per "+(S.v.key||"API key")+", backed by the existing Redis client.\n2. Register it in src/app.ts for the 14 public routes only.\n3. Return 429 with a Retry-After header.\n4. Add tests: under the limit, at the limit, after the window resets.\nNot included: admin routes, per-plan limits.",700);turn([["out",700,true]]);planGate(next)},1]]},
 {t:"Let Claude implement and test",q:"How do I know it worked?",p:"With the plan approved, Claude writes the code and runs the tests it planned. Depending on the mode you chose, you approve each edit or the classifier does.",w:"The plan named its own check (the three tests). That is what makes the result verifiable.",a:[["Implement the plan",()=>edits("src/middleware/rateLimit.ts","+ export function rateLimit(opts) { ... }\n+ // registered for 14 public routes in src/app.ts",()=>{T("Write","src/middleware/rateLimit.ts",700,"48 lines");T("Edit","src/app.ts",300);T("Write","tests/rateLimit.test.ts",600,"3 tests");turn([["tools",1600]]);bash("npm test -- rateLimit",()=>{T("Bash","npm test -- rateLimit",900,"3 passed, 0 failed");C("Implemented as planned. The three rate-limit tests pass.",300);turn([["tools",900],["out",300,true]]);next()})}),1]]},
 {t:"Get an independent review",q:"How do I know it worked?",p:"Passing tests show the code does what Claude intended. A review in a fresh subagent checks whether the intent was right. /code-review does this.",w:"For a subtle review, raising the effort level helps more than adding \"be thorough\" to the prompt.",a:[["Run /code-review",()=>{U("/code-review",0);subagent("code review",11300,520,["Reads the diff with no memory of how it was written.","1 finding: the limiter keys on the raw header, so \"ABC\" and \"abc\" get separate buckets."]);ask({title:"1 finding: key is not normalised",opts:["Fix this one","Skip"],hint:"In the desktop app this appears as a review card with the same choices."},i=>{if(i){Y("Finding skipped.");next();return}edits("src/middleware/rateLimit.ts","-     const key = req.headers['x-api-key'];\n+     const key = normalise(req.headers['x-api-key']);",()=>{T("Edit","src/middleware/rateLimit.ts",250);T("Bash","npm test -- rateLimit",600,"4 passed, 0 failed");turn([["tools",850]]);next()})})},1]]},
 {t:"Planned, built, checked",p:"Compare the meters with the bug scenario: two subagents did the heavy reading elsewhere, so your own conversation stayed small. Try the same scenario and answer \"No, keep planning\", or pick another one.",w:"Plan mode is the modern form of explore first, then code.",a:[]}
]};

/* ---------- scenario 4: connect a tool ---------- */
SCN.mcp={title:"Connect a tool",blurb:"MCP servers, tool search, large results.",surface:"terminal",
 steps:[
 {t:"Ask for something Claude can't reach",q:"What does it see?",p:"Ask about your open pull requests. Claude has no connection to GitHub in this session.",w:"Claude can only act through the tools it has. /mcp shows which outside systems are connected.",a:[["Ask about open pull requests",()=>{U("what are my open pull requests?",15);C("I don't have a GitHub connection in this session, so I can't list them. You can add one as an MCP server, or I can try the gh command-line tool if it is installed.",70);turn([["msgs",15],["out",70,true]]);next()},1]]},
 {t:"Add a server and choose its scope",q:"What may it do?",p:"You add an MCP server from your shell with claude mcp add. The scope decides who gets it.",w:"Project scope writes .mcp.json into the repository, so teammates get the same server after approving it.",a:[["Add a GitHub server",()=>{Y("In your shell (example URL):\n  claude mcp add --transport http github https://mcp.example.com/github");ask({title:"Which scope?",opts:["Local: just me, in this project (the default)","Project: shared with the team through .mcp.json","User: me, in every project"],hint:"Set with the --scope flag in the real command."},i=>{Y(["Saved to ~/.claude.json under this project. Only you see it.","Saved to .mcp.json in the repository. Teammates are asked to approve it on first use.","Saved to ~/.claude.json for all your projects."][i]+"\nStartup context grew by about 60 tokens: tool names only. The full tool descriptions stay out until needed.");S.base.mcp+=60;S.ctx.mcp+=60;next()})},1]]},
 {t:"Use the tool",q:"What does it see?",p:"Ask again. Claude first searches for the right tool, which loads that tool's description, then calls it. In Manual mode you approve the call.",w:"Only the tool that is used gets loaded. This is tool search, and it is on by default.",a:[["Ask again",()=>{U("what are my open pull requests?",15);T("ToolSearch","github pull requests",1400,"Loaded 3 tool descriptions on demand");const run=()=>{T("mcp__github__list_pull_requests","state: open",3200,"6 open pull requests");C("You have 6 open pull requests. The oldest, #482 \"Rework checkout totals\", has 41 comments and is waiting on your review.",300);turn([["msgs",15],["tools",4600],["out",300,true]]);next()};if(S.mode==="manual"){ask({title:"Use tool: github list_pull_requests",body:"This tool requires approval",opts:["Yes","Yes, and don't ask again for this tool","No"],hint:"Option wording approximated."},i=>{if(i===2){C("Okay, I won't call it.");return}run()})}else{if(S.mode==="plan")Y("Plan mode allows read-only tools.");run()}},1]]},
 {t:"Meet a large result",q:"What does it see?",p:"Ask for the full discussion on that pull request. Tool results go straight into context, and some are big.",w:"Claude Code warns above 10,000 tokens and caps an MCP result at 25,000 by default. Asking a narrower question is the cheap fix.",a:[["Ask for the whole discussion",()=>{U("show me the full discussion on #482",15);T("mcp__github__get_pull_request_comments","pull: 482",12400,"Warning: large MCP response (about 12,400 tokens)");C("Summary of 41 comments: the open disagreement is whether rounding happens per line or on the total.",350);turn([["msgs",15],["tools",12400],["out",350,true]]);next()},1],["Ask a narrower question instead",()=>{U("on #482, what is still unresolved? just the open threads",20);T("mcp__github__get_pull_request_comments","pull: 482, unresolved only",1900,"3 unresolved threads");C("Three threads are open, all about whether rounding happens per line or on the total.",200);turn([["msgs",20],["tools",1900],["out",200,true]]);next()}]]},
 {t:"See what tool search saves",q:"What does it see?",p:"Now imagine five connected servers with tool search switched off. Every tool description from every server would load before you type.",w:"Anthropic's figure for a typical five-server setup is about 55,000 tokens of tool definitions.",a:[["Load every tool description upfront",()=>{S.v.mcp0=S.ctx.mcp;S.ctx.mcp=55000;S.scale="win";Y("Tool search off, five servers: about 55,000 tokens of tool definitions now sit in every request, used or not.");next()},1]]},
 {t:"Turn tool search back on",q:"What does it see?",p:"Switch tool search back on and the names-only cost returns.",w:"Fewer, well-chosen servers also help Claude pick the right tool. Accuracy drops once dozens of tools are in view.",a:[["Turn tool search back on",()=>{S.ctx.mcp=S.v.mcp0||180;S.scale="zoom";Y("Tool search on: back to tool names only.");next()},1]]},
 {t:"Connected, at a sensible cost",p:"In the chat app the same idea is called a connector, added under Customize. Remote connectors work on every surface; local ones run on your computer and need a full restart after a config change. Try /mcp here, or pick another scenario.",w:"Before adding a server, check whether a command-line tool you already have does the job with less context.",a:[]}
]};

/* ---------- scenario 5: a long chat with documents ---------- */
function chatTurns(){
 for(let i=0;i<10;i++)turn([["msgs",50],["out",400,true]]);
 U("(ten follow-up questions about the report)",500);C("(ten answers)",4000);
 Y("Ten questions added 4,500 tokens to the conversation. To answer them, Claude processed about "+n(S.cost.proc)+" tokens in total, because the 38,000-token report was resent with every question.\nThat processed total is what your usage limit counts.");next();
}
SCN.chat={title:"A long chat with documents",blurb:"Uploads, usage vs length, projects.",surface:"desktop",kind:"chat",
 base:{sys:2600,projmd:0,automem:400,skills:400,usermd:150,env:0,mcp:900},
 labels:{sys:"System prompt",projmd:"Project instructions",automem:"Memory",skills:"Skill descriptions",usermd:"Your instructions for Claude",env:"Environment info",mcp:"Connector tools",files:"Uploaded files and knowledge",msgs:"Your messages",tools:"Tool and search results",out:"Claude's replies"},
 steps:[
 {t:"Attach a document",q:"What does it see?",p:"This scenario is about the chat app, so it opens on the Desktop tab. Attach a 42-page report. The whole file goes into the context window.",w:"Anthropic does not publish component sizes for the chat apps, so every number in this scenario is an illustration.",a:[["Attach annual-report.pdf",()=>{T("Upload","annual-report.pdf (42 pages)",38000,"The full document enters context");turn([["files",38000]]);next()},1]]},
 {t:"Ask with the document first, the question last",q:"What does it see?",p:"Ask for a summary. Putting long material before the question is the layout Anthropic recommends; attaching a file and then asking does that for you.",w:"In Anthropic's tests, a question placed after long documents improved answer quality by up to 30%.",a:[["Ask for a summary",()=>{U("Summarise the three biggest risks in this report, with page numbers.",60);C("1. Supplier concentration (p. 14). 2. Currency exposure (p. 22). 3. A delayed product launch (p. 31).",900);turn([["msgs",60],["out",900,true]]);next()},1]]},
 {t:"Keep asking in the same chat",q:"What does it see?",p:"Ask ten follow-up questions. Watch the two meters separately: the context grows slowly, the processed total grows fast.",w:"Each message sends the whole conversation again, attachment included.",a:[["Ask ten follow-ups",chatTurns,1]]},
 {t:"An unrelated question: here or in a new chat?",q:"What does it see?",p:"You want to ask something that has nothing to do with the report. Where you ask it changes what it costs.",w:"A new chat resets length. It does not reset your usage for the day; it just stops adding to it so quickly.",a:[["Choose where to ask",()=>ask({title:"Where do you ask the unrelated question?",opts:["In this chat","In a new chat"],hint:"A choice made for this simulation."},i=>{const here=total()+60,fresh=baseline()+60;Y((i?"New chat":"This chat")+" chosen.\n  In this chat the question is processed with "+n(here)+" tokens of context.\n  In a new chat: "+n(fresh)+" tokens.\nSame question, about "+Math.round(here/fresh)+" times the usage if asked here.");next()}),1]]},
 {t:"Move recurring documents into a Project",q:"What does it see?",p:"If you keep coming back to these reports, put them in a Project. Add thirty more and the knowledge no longer fits in the window, so Claude switches to retrieval: it searches the files and loads only the relevant passages.",w:"Retrieval turns on automatically on paid plans and expands capacity up to 10x. With it on, ask for specific things: Claude has not read every page.",a:[["Create the project and add 30 reports",()=>{S.ctx.files=4200;S.ctx.projmd=350;S.base.projmd=350;Y("Project created with 31 reports. Retrieval is on.\nPer question, about 4,200 tokens of relevant passages are loaded instead of every file. Project instructions add 350 tokens to each chat.");U("Across all the reports, which year first mentions currency exposure?",40);T("Project knowledge search","currency exposure",0,"Passages from 4 reports retrieved");C("The 2019 report (p. 18) is the first to list it as a risk.",250);turn([["msgs",40],["out",250,true]]);next()},1]]},
 {t:"Two limits, two fixes",p:"Length is how much one chat can hold; a new chat or a project fixes it. Usage is how much you process over time, in a five-hour window plus weekly caps shared with Claude Code; shorter chats, fewer attachments per chat and a lighter model stretch it. Pick another scenario above.",w:"When a long chat nears the window, Claude summarises earlier messages so you can continue. That is the chat app's version of compaction.",a:[]}
]};

/* ---------- typed input ---------- */
const REAL={init:"creates a starter CLAUDE.md for the project (see the \"First hour\" scenario)",resume:"reopens an earlier conversation",goal:"sets a finish condition Claude keeps working toward","code-review":"reviews changes in a fresh subagent (see the \"Plan\" scenario)",skills:"lists available skills",plugin:"installs and manages plugins",diff:"shows changes in the terminal",status:"shows version, account and where settings come from",hooks:"lists active hooks",autocompact:"changes the auto-compaction point, for example /autocompact 1M",fast:"toggles fast mode",cost:"is now an alias of /usage",stats:"is now an alias of /usage",review:"is now an alias of /code-review",agents:"now prints a reminder; the setup wizard was removed",config:"opens settings",export:"saves the conversation as text",doctor:"checks your setup and proposes fixes"};
const HELP="Commands in this simulator\n  /context   what is in the window right now\n  /compact [focus]   summarize the conversation\n  /clear     start a new conversation\n  /rewind    go back to a checkpoint\n  /btw <question>   side question that stays out of history\n  /memory    instruction files that are loaded\n  /model [name]   fable, opus, sonnet or haiku\n  /effort [level]   low, medium, high, xhigh or max\n  /usage     tokens and cost so far\n  /permissions   current mode and rules\n  /plan      switch to plan mode\n  /mcp       connected servers\nAlso: !command runs a shell command, @file loads a file, Shift+Tab cycles modes in the terminal.";
function command(text){
 const parts=text.slice(1).split(/\s+/),c=parts[0].toLowerCase(),rest=parts.slice(1).join(" ");
 U(text,0);
 if(c==="help")Y(HELP);
 else if(c==="context"){const L=["Context usage: "+n(total())+" of 1,000,000 tokens ("+(total()/1e4).toFixed(1)+"%)"];CATS.forEach(x=>{if(S.ctx[x.k])L.push("  "+(label(x.k)+" ".repeat(36)).slice(0,36)+(" ".repeat(9)+n(S.ctx[x.k])).slice(-9))});L.push("Layout approximated. The real command draws a coloured grid by category.");Y(L.join("\n"))}
 else if(c==="compact"){doCompact(rest);if(S.scn==="bug"&&S.step===5)next()}
 else if(c==="clear"||c==="new"||c==="reset"){doClear();if(S.scn==="bug"&&S.step===6)next()}
 else if(c==="rewind"||c==="undo")doRewind();
 else if(c==="btw")Y("Side answer (not added to history)"+(rest?" to \""+rest+"\"":"")+": your question and this reply leave the context untouched, so the meter does not move.");
 else if(c==="memory")Y("Instruction files loaded at startup\n  Your own (~/.claude/CLAUDE.md)      "+n(S.base.usermd)+" tokens\n  Project (./CLAUDE.md)               "+n(S.base.projmd)+" tokens\n  Auto memory (MEMORY.md)             "+n(S.base.automem)+" tokens\nThese load in full on every request. Keep each CLAUDE.md under about 200 lines.");
 else if(c==="model"){const k=rest.toLowerCase();if(MODELS[k]){S.model=k;Y("Model set to "+MODELS[k].l+".")}else Y("Models: fable, opus, sonnet, haiku. Current: "+MODELS[S.model].l+". Each has a 1M-token window and 128K max output.")}
 else if(c==="effort"){const k=rest.toLowerCase();if(EFFORT.indexOf(k)>=0){S.effort=k;Y("Effort set to "+k+". Higher effort means more reasoning, which is billed as output tokens.")}else Y("Effort levels: low, medium, high, xhigh, max. Current: "+S.effort+".")}
 else if(c==="usage")Y("Session so far on "+MODELS[S.model].l+"\n  In context now:        "+n(total())+" tokens\n  Processed in total:    "+n(S.cost.proc)+" tokens\n  Cost with caching:     "+money(S.cost.c)+"\n  Cost without caching:  "+money(S.cost.nc)+"\nIllustrative API prices.");
 else if(c==="permissions")Y("Mode: "+MODES[S.mode].l+"\nAllow rules: "+(S.rules.length?S.rules.map(r=>"Bash("+r+")").join(", "):"none yet")+"\nRules are checked in order: deny, then ask, then allow."+(surface==="desktop"?"\nIn the real desktop app this terminal dialog is not available; rules are edited in settings.":""));
 else if(c==="plan"){S.mode="plan";Y("Plan mode on. Claude can read and propose, but not edit.")}
 else if(c==="mcp")Y(S.base.mcp>120||S.scn!=="mcp"?"MCP servers (sample)\n  github   connected   tool descriptions deferred until needed\nOnly tool names load at startup.":"No MCP servers configured. Add one with: claude mcp add");
 else if(REAL[c])Y("/"+c+" is a real command that "+REAL[c]+". It is not simulated here.");
 else Y("Unknown command: /"+c+". Try /help.");
}
function submit(text){
 text=text.trim();if(!text)return;
 if(S.pending){Y("Answer the open request first by choosing one of its options.");return render()}
 snap();
 if(text[0]==="/")command(text);
 else if(text[0]==="!"){
  if(surface==="vscode")Y("The ! shell shortcut is not available in the VS Code extension. Use the integrated terminal.");
  else{U(text,0);T("Bash",text.slice(1).trim()||"(empty)",300,"Shell mode: the command and its output both enter context");turn([["tools",300]])}
 }
 else if(sc().steps[S.step].free)sc().steps[S.step].free(text);
 else{const m=text.match(/@(\S+)/);
  if(m){U(text,60);T("Read",m[1],1100,"An @-mention loads the file into context");C("That file is in context now. Use the step button to continue the guided task.",40);turn([["msgs",60],["files",1100],["out",40,true]])}
  else{U(text,40);C("This simulation follows scripted tasks, so I can't answer free-form questions. Use the step button, or try /help, /context, /compact, /clear, /rewind or /btw.",60);turn([["msgs",40],["out",60,true]])}}
 render();
}

/* ---------- rendering ---------- */
function renderPicker(){
 $("scn").innerHTML=ORDER.map(k=>'<button data-scn="'+k+'" aria-pressed="'+(S.scn===k)+'"><b>'+h(SCN[k].title)+"</b><span>"+h(SCN[k].blurb)+"</span></button>").join("");
}
function renderCoach(){
 const st=sc().steps[S.step],el=$("coach"),tot=sc().steps.length;
 el.innerHTML='<div><div class="step">'+h(sc().title)+" · step "+(S.step+1)+" of "+tot+(st.q?'<span class="qtag">'+h(st.q)+"</span>":"")+"</div><h3>"+h(st.t)+"</h3><p>"+h(st.p)+'</p><p class="why">'+h(st.w)+'</p></div><div class="acts" id="coach-acts"></div>';
 const a=$("coach-acts");
 st.a.forEach(x=>{const b=document.createElement("button");b.className="btn"+(x[2]?" primary":"");b.textContent=x[0];b.disabled=!!S.pending;b.onclick=()=>{if(S.pending)return;snap();x[1]();render()};a.appendChild(b)});
 if(S.pending){const d=document.createElement("div");d.style.cssText="font-size:13.5px;color:var(--warn)";d.textContent="Waiting for your answer in the surface below.";a.appendChild(d)}
 const r=document.createElement("button");r.className="btn quiet";r.textContent="Restart this scenario";r.onclick=()=>{newSession(S.scn);render()};a.appendChild(r);
}
const NOTES={
 terminal:"The full-featured surface, and the only one that scripts (claude -p). Click the mode line or press Shift+Tab in the prompt to cycle modes. Token badges are added by this simulator; the real terminal does not show them.",
 desktop:"Chat and agentic work share one message box. For code work, the row under the box holds environment, folder, permission mode and model, and panes on the right show changes, context and background tasks.",
 vscode:"The same agent inside the editor. Your selection and open file are sent automatically, edits arrive as side-by-side diffs, and the context indicator appears once usage passes 50%."
};
const tokBadge=t=>t===undefined?"":'<span class="tok num'+(t?"":" zero")+'">'+(t?"+"+n(t):"+0")+" tok</span>";
function permHTML(){
 const p=S.pending;if(!p)return"";
 return '<div class="perm"><h4>'+h(p.title)+"</h4>"+(p.pre?"<pre>"+h(p.pre)+"</pre>":"")+(p.body?h(p.body):"")+'<div class="opts">'+p.opts.map((o,i)=>'<button data-perm="'+i+'">'+(i+1)+". "+h(o)+"</button>").join("")+"</div>"+(p.hint?'<div class="hint">'+h(p.hint)+"</div>":"")+"</div>";
}
function renderLog(kind){
 const term=kind==="terminal",out=[],chat=sc().kind==="chat";
 S.log.forEach(e=>{
  if(e.type==="banner")out.push(term?'<div class="t-banner"><b>✻ Claude Code</b> v2.1.335 · '+MODELS[S.model].l+" · ~/projects/shop-api<br>Loaded before you type: "+n(baseline())+" tokens. Try /help or /context.</div>"
   :'<div class="c-sys">'+(chat?"New chat":"Session started in shop-api")+" on "+MODELS[S.model].l+". "+n(baseline())+" tokens of instructions and tool names are loaded before you type.</div>");
  else if(e.type==="user")out.push('<div class="'+(term?"t-user":"c-user")+'">'+h(e.text)+tokBadge(e.tok)+"</div>");
  else if(e.type==="claude")out.push('<div class="'+(term?"t-claude":"c-claude")+'">'+h(e.text)+tokBadge(e.tok)+"</div>");
  else if(e.type==="tool"){
   if(term)out.push('<div class="t-tool">'+h(e.name)+"("+h(e.arg)+")"+tokBadge(e.tok)+"</div>"+(e.detail?'<div class="t-sub">⎿ '+h(e.detail)+"</div>":""));
   else out.push('<div class="c-tool"><b>'+h(e.name)+"</b> "+h(e.arg)+tokBadge(e.tok)+(e.detail?"<small>"+h(e.detail)+"</small>":"")+"</div>")}
  else if(e.type==="sub")out.push('<div class="'+(term?"t-sys":"c-sys")+'">'+h(e.text)+tokBadge(e.tok)+"</div>");
  else out.push('<div class="'+(term?"t-sys":"c-sys")+'">'+h(e.text)+"</div>");
 });
 out.push(permHTML());
 const el=$("log-"+kind);el.innerHTML=out.join("");el.scrollTop=el.scrollHeight;
}
function renderSurfaces(){
 const f=sc().file,chat=sc().kind==="chat";
 ["terminal","desktop","vscode"].forEach(k=>{$("s-"+k).classList.toggle("on",surface===k);$("tab-"+k).setAttribute("aria-selected",surface===k?"true":"false");renderLog(k)});
 $("surfnote").textContent=(chat&&surface!=="desktop"?"This scenario is about the chat app. The same conversation is shown here, but uploads and projects live in the Desktop tab. ":"")+NOTES[surface];
 $("t-mode").textContent=MODES[S.mode].t+" (shift+tab to cycle)";
 ["desktop","vscode"].forEach(k=>{$("mode-"+k).value=S.mode;$("model-"+k).value=S.model});
 $("model-side").value=S.model;
 $("d-chips").style.display=chat?"none":"contents";
 $("d-recent").textContent=chat?"Report questions":sc().title;
 const pend=S.edit==="pending";
 const dd=f?'<div class="diff">'+f.neu.map((l,i)=>'<div'+(f.add.indexOf(i)>=0?' class="add"':"")+">"+h((f.add.indexOf(i)>=0?"+ ":"  ")+l)+"</div>").join("")+"</div>":"";
 $("d-pane").innerHTML=chat
  ?"<h5>Files in this chat</h5><div>"+(S.ctx.files?n(S.ctx.files)+" tokens of documents":"None yet")+"</div><h5>Context</h5><div class=\"num\">"+n(total())+" of 1,000,000 tokens</div><h5>Processed so far</h5><div class=\"num\">"+n(S.cost.proc)+" tokens<br><span style=\"color:var(--muted)\">This is what usage limits count.</span></div>"
  :"<h5>Changes</h5><div>"+(S.edit==="none"||!f?'<span class="badge">No changes yet</span>':'<span class="badge '+(pend?"pend":"ok")+'">'+(pend?"Waiting for your review":"Applied")+"</span> "+h(f.name)+'<div style="margin-top:6px">'+dd+"</div>")+"</div><h5>Context</h5><div class=\"num\">"+n(total())+" of 1,000,000 tokens</div><h5>Background tasks</h5><div>"+h(S.bg)+"</div>";
 $("v-file").textContent=f?f.name:"README.md";
 $("v-edstate").innerHTML=pend?'<span class="badge pend">Proposed change</span>':S.edit==="applied"&&f?'<span class="badge ok">Edited by Claude</span>':"";
 if(!f)$("v-code").innerHTML="<pre>"+h("# shop-api\n\nNo file changes in this scenario.\nThe Claude panel on the right shows the conversation.")+"</pre>";
 else if(pend)$("v-code").innerHTML='<div class="sbs"><div class="diff">'+f.old.map((l,i)=>"<div"+(f.del.indexOf(i)>=0?' class="del"':"")+">"+h(l)+"</div>").join("")+'</div><div class="diff">'+f.neu.map((l,i)=>"<div"+(f.add.indexOf(i)>=0?' class="add"':"")+">"+h(l)+"</div>").join("")+"</div></div>";
 else $("v-code").innerHTML="<pre>"+h((S.edit==="applied"?f.neu:f.old).join("\n"))+"</pre>";
 $("v-edacts").innerHTML=S.pending&&S.pending.isEdit?'<button class="btn primary" data-perm="0">Accept</button><button class="btn" data-perm="2">Reject</button>':'<span style="font-size:12.5px;color:var(--muted)">Alt+K inserts a reference such as @'+h(f?f.name:"README.md")+"#1-6</span>";
 const pct=total()/1e6*100;
 $("v-ctx").textContent=pct>=50?"Context "+pct.toFixed(0)+"%":"Context indicator hidden below 50% (now "+pct.toFixed(1)+"%)";
}
function renderMeters(){
 const t=total();
 if(S.scale==="zoom"&&t>30000)S.scale=t>400000?"full":"win";
 const max={zoom:30000,win:400000,full:1000000}[S.scale];
 $("m-total").textContent=n(t);$("m-max").textContent=n(max);
 document.querySelectorAll("[data-scale]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.scale===S.scale?"true":"false"));
 $("m-bar").innerHTML=CATS.map(c=>{const v=S.ctx[c.k];return v?'<i style="width:'+(v/max*100)+"%;background:"+c.c+'" title="'+h(label(c.k))+": "+n(v)+'"></i>':""}).join("");
 $("m-mark").innerHTML=S.scale==="zoom"?'<span class="nomark">Zoomed in to the first 30K. Auto-compact sits at 367K, far off this scale.</span>':'<span style="left:'+(367000/max*100)+"%"+(S.scale==="win"?";--a:92%":"")+'">auto-compact 367K</span>';
 const lg=[];
 CATS.forEach(c=>{if(c.g)lg.push('<li style="display:block"><span class="grp">'+c.g+"</span></li>");const v=S.ctx[c.k];if(v||S.base[c.k]||["msgs","files","tools","out"].indexOf(c.k)>=0)lg.push('<li class="'+(v?"":"z")+'"><i style="background:'+c.c+'"></i><span>'+h(label(c.k))+"</span><span>"+n(v)+"</span></li>")});
 $("m-legend").innerHTML=lg.join("");
 $("m-sub").innerHTML=S.sub?"<b>Subagent's own window</b><br>"+n(S.sub.used)+" tokens used there, "+n(S.sub.back)+' returned here.<div class="bar" style="height:12px;margin-top:6px"><i style="width:'+Math.min(100,S.sub.used/30000*100)+'%;background:#8f98a8"></i></div>':"<b>Subagent's own window</b><br><span style=\"color:var(--muted)\">No subagent has run yet.</span>";
 $("p-cache").textContent=money(S.cost.c);$("p-nocache").textContent=money(S.cost.nc);$("p-proc").textContent=n(S.cost.proc);
 $("m-modes").innerHTML=Object.keys(MODES).map(k=>'<li class="'+(k===S.mode?"on":"")+'"><b>'+MODES[k].l+(k===S.mode?" · current":"")+"</b><span>"+MODES[k].d+"</span></li>").join("");
}
function render(){renderPicker();renderCoach();renderSurfaces();renderMeters()}

/* ---------- wiring ---------- */
function init(){
 const opts=(sel,obj,keys)=>{sel.innerHTML=keys.map(k=>'<option value="'+k+'">'+obj[k].l+"</option>").join("")};
 opts($("mode-desktop"),MODES,["manual","acceptEdits","plan","auto","bypass"]);
 opts($("mode-vscode"),MODES,["auto","manual","plan","acceptEdits","bypass"]);
 ["model-desktop","model-vscode","model-side"].forEach(id=>{opts($(id),MODELS,["fable","opus","sonnet","haiku"]);$(id).onchange=function(){S.model=this.value;render()}});
 ["mode-desktop","mode-vscode"].forEach(id=>{$(id).onchange=function(){S.mode=this.value;render()}});
 const cycle=()=>{S.mode=CYCLE[(CYCLE.indexOf(S.mode)+1)%CYCLE.length];render()};
 $("t-mode").onclick=cycle;
 ["terminal","desktop","vscode"].forEach(k=>{const inp=$("in-"+k);inp.addEventListener("keydown",e=>{
  if(e.key==="Enter"){const v=inp.value;inp.value="";submit(v)}
  else if(e.key==="Tab"&&e.shiftKey&&k==="terminal"){e.preventDefault();cycle()}})});
 document.addEventListener("click",e=>{
  const t=e.target.closest("[data-perm],[data-send],[data-scale],[data-s],[data-scn]");if(!t)return;
  if(t.dataset.perm!==undefined)resolve(+t.dataset.perm);
  else if(t.dataset.send){const inp=$("in-"+t.dataset.send),v=inp.value;inp.value="";submit(v)}
  else if(t.dataset.scale){S.scale=t.dataset.scale;renderMeters()}
  else if(t.dataset.s){surface=t.dataset.s;render()}
  else if(t.dataset.scn){newSession(t.dataset.scn);render()}
 });
 newSession("bug");render();
}
window.SIM={init:init,_t:{get S(){return S},SCN:SCN,ORDER:ORDER,newSession:newSession,resolve:resolve,submit:submit,total:total,snap:snap}};
})();
