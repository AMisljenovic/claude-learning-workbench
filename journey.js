/* Start here: a guided journey with three.js scenes. All numbers in this file are made up to show an idea. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const h=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=window.THREE;
const calm=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const C={accent:0xd97757,blue:0x7fc8d8,ink:0xece8df,muted:0x8f897c,line:0x5a554b,good:0x8cc08f,warn:0xe0a458,violet:0x7d6bd0,yellow:0xdcb234,pink:0xde5f7c,teal:0x0f9d8f,indigo:0x5b6ee1,rust:0xc4623a,floor:0x2e2c27};

/* ---------- one shared 3D canvas ---------- */
let G=null;
function glInit(){
 if(G!==null)return G;
 try{
  if(!T)throw new Error("three.js not loaded");
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1.6,.1,200),root=new T.Group();
  scene.add(new T.AmbientLight(0xffffff,.85));const dl=new T.DirectionalLight(0xffffff,.8);dl.position.set(5,9,7);scene.add(dl);scene.add(root);
  G={renderer:renderer,scene:scene,camera:camera,root:root,cv:renderer.domElement,th:0,ph:1.2,dist:14,tg:new T.Vector3(),picks:[],tick:null,click:null,ray:new T.Raycaster(),auto:false};
  const cv=G.cv;cv.className="jr-cv";cv.setAttribute("aria-hidden","true");
  let d=null,mv=false;
  cv.addEventListener("pointerdown",e=>{d={x:e.clientX,y:e.clientY,th:G.th,ph:G.ph};mv=false;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener("pointermove",e=>{if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>5)mv=true;if(mv){G.th=d.th-dx*.008;G.ph=Math.max(.35,Math.min(1.52,d.ph-dy*.006));G.auto=false}});
  cv.addEventListener("pointerup",e=>{if(!d)return;d=null;if(mv||!G.click)return;const r=cv.getBoundingClientRect(),m=new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);G.ray.setFromCamera(m,G.camera);const hit=G.ray.intersectObjects(G.picks,false)[0];if(hit)G.click(hit.object.userData)});
  cv.addEventListener("pointercancel",()=>{d=null});
  window.addEventListener("resize",size);
  setInterval(frame,33);
 }catch(e){G=false}
 return G;
}
function frame(){
 if(!G||!G.cv.isConnected||!$("v-basics").classList.contains("on"))return;
 if(G.auto&&!calm)G.th+=.004;
 if(G.tick)G.tick(Date.now());
 const c=G.camera,s=Math.sin(G.ph);
 c.position.set(G.tg.x+G.dist*s*Math.sin(G.th),G.tg.y+G.dist*Math.cos(G.ph),G.tg.z+G.dist*s*Math.cos(G.th));c.lookAt(G.tg);
 G.renderer.render(G.scene,c);
}
function size(){if(!G||!G.cv.parentNode)return;const w=G.cv.parentNode.clientWidth||300,hh=Math.round(Math.min(400,Math.max(250,w*.66)));G.renderer.setSize(w,hh);G.camera.aspect=w/hh;G.camera.updateProjectionMatrix()}
function clearRoot(){while(G.root.children.length){const o=G.root.children[0];G.root.remove(o);o.traverse(x=>{if(x.geometry)x.geometry.dispose();if(x.material){if(x.material.map)x.material.map.dispose();x.material.dispose()}})}G.picks=[];G.tick=null;G.click=null}
const mat=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.05},o||{}));
const glow=c=>({emissive:c,emissiveIntensity:.55});
const add=o=>{G.root.add(o);return o};
const V=(x,y,z)=>new T.Vector3(x,y,z);
function box(w,hh,dp,c,o){return new T.Mesh(new T.BoxGeometry(w,hh,dp),mat(c,o))}
function ball(r,c,o){return new T.Mesh(new T.SphereGeometry(r,24,16),mat(c,o))}
function label(text,opt){opt=opt||{};const fs=44,cv=document.createElement("canvas"),x=cv.getContext("2d"),font="600 "+fs+"px 'IBM Plex Mono', ui-monospace, monospace";x.font=font;const w=Math.ceil(x.measureText(text).width)+28;cv.width=w;cv.height=fs+24;const y=cv.getContext("2d");y.font=font;if(opt.bg){y.fillStyle=opt.bg;y.fillRect(0,0,w,cv.height)}y.fillStyle=opt.color||"#ece8df";y.textBaseline="middle";y.fillText(text,14,cv.height/2+2);const tx=new T.CanvasTexture(cv);tx.minFilter=T.LinearFilter;const sp=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthTest:false}));const s=opt.size||.5;sp.scale.set(s*w/cv.height,s,1);return sp}
function seg(a,b,c,op){return new T.Line(new T.BufferGeometry().setFromPoints([a,b]),new T.LineBasicMaterial({color:c,transparent:true,opacity:op===undefined?1:op}))}
function arcTube(a,b,lift,c,rad){const m=a.clone().add(b).multiplyScalar(.5);m.y+=lift;return new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a,m,b),24,rad,6,false),mat(c,glow(c)))}
function at(o,x,y,z){o.position.set(x,y,z);return o}
function cam(th,ph,dist,x,y,z,auto){G.th=th;G.ph=ph;G.dist=dist;G.tg.set(x,y,z);G.auto=!!auto}
const bars=list=>'<div class="b-cands">'+list.map((c,i)=>'<div class="b-cand'+(c[2]?" top":"")+'"><span>'+h(c[0])+'</span><div class="b-barw"><i style="width:'+c[1]+'%"></i></div><span class="num">'+c[1]+"%</span></div>").join("")+"</div>";

/* ---------- chapter state ---------- */
/* 2: next word */
const S1P="The cat sat on the";let s1=[],s1note="";
function s1opts(w){const k=w.length,l=w[k-1];
 if(!k)return[["mat",62],["sofa",21],["roof",9]];
 if(l==="."||k>=6)return null;
 if(k===1)return{mat:[[".",45],["and",40],["quietly",8]],sofa:[["and",44],[".",40],["again",9]],roof:[["and",40],["watching",32],[".",20]]}[l];
 if(l==="and")return[["purred",55],["slept",30],["sang",3]];
 if(l==="watching")return[["birds",60],["the",25],["nothing",8]];
 if(l==="the")return[["birds",70],["street",20],["moon",8]];
 return[[".",85],["happily",9],["twice",3]]}
const s1text=()=>{let t=S1P;s1.forEach(w=>{t+=(w==="."?"":" ")+w});return t};
function s1pick(i){const o=s1opts(s1);if(!o)return;s1.push(o[i][0]);s1note=o[i][1]<10?"You chose a word the model rated at only "+o[i][1]+"%. Unlikely picks are how odd or wrong sentences happen.":o[i][1]>=40?"A likely word. Most of the time the model takes one of these.":"A possible word, though not the favourite. This is why the same question can get different answers."}
/* 3: training */
let s2=0;
const s2p=()=>{const f=s2/100;return[["blue",Math.round(30+61*f)],["banana",Math.round(36-35*f)],["grey",Math.round(34-26*f)]]};
/* 4: tokens */
let s3txt="Why is the login test failing unexpectedly?";
/* 5: meaning map */
const WORDS=[["cat",-3.2,1.4,.4,0],["dog",-2.6,1.0,-.6,0],["horse",-3.7,.3,-.3,0],["bird",-2.3,2.1,.7,0],["fish",-3.5,2.0,-1.1,0],
 ["bread",3.0,1.2,.6,1],["apple",2.4,1.9,-.2,1],["cheese",3.5,.5,.1,1],["soup",3.4,1.8,1.1,1],["rice",2.6,.4,1.0,1],
 ["function",.3,-1.7,2.6,2],["bug",-.5,-1.2,2.2,2],["test",.9,-1.1,3.0,2],["server",.4,-2.4,2.0,2],["file",1.1,-1.9,2.3,2],
 ["happy",.2,2.9,-2.8,3],["sad",-.5,2.3,-3.1,3],["angry",.7,2.1,-3.4,3],["calm",.9,3.1,-2.3,3],["afraid",-.2,1.7,-2.6,3],
 ["mouse",-1.6,-.1,1.3,4],["python",-1.2,-.7,1.6,4]];
WORDS.forEach(w=>{w[1]*=1.3;w[2]*=1.3;w[3]*=1.3});
const WCOL=[C.blue,C.yellow,C.accent,C.violet,C.good],WGRP=["animals","food","software","feelings","two meanings"];
let s4="cat";
const near=w=>{const a=WORDS.find(x=>x[0]===w);return WORDS.filter(x=>x!==a).map(x=>[x[0],Math.hypot(x[1]-a[1],x[2]-a[2],x[3]-a[3])]).sort((p,q)=>p[1]-q[1]).slice(0,3).map(x=>x[0])};
/* 6: attention */
let s5={f:9,small:false};
const s5tok=()=>["The","trophy","did","not","fit","in","the","suitcase","because","it","was","too",s5.small?"small":"big"];
function s5w(){const f=s5.f,sm=s5.small;
 if(f===9)return sm?{7:64,1:18,4:10,12:5}:{1:62,7:20,4:10,12:5};
 if(f===12)return sm?{9:45,7:30,11:15,4:6}:{9:45,1:30,11:15,4:6};
 if(f===4)return{1:40,7:35,3:20};
 return null}
/* 7: desk */
const KIND={base:["Standing instructions",C.indigo,"#5b6ee1"],note:["Your notes file",C.teal,"#0f9d8f"],sum:["Summary of earlier talk",C.violet,"#7d6bd0"],file:["Files and documents",C.yellow,"#dcb234"],talk:["Conversation",C.pink,"#de5f7c"],res:["Command results",C.rust,"#c4623a"]};
let desk,proc,dmsg;
const deskTot=()=>Object.keys(desk).reduce((a,k)=>a+desk[k],0);
function deskReset(){desk={base:4,note:2,sum:0,file:0,talk:0,res:0}}
function deskDo(a){
 if(a==="new"){deskReset();dmsg="New conversation. The old one is gone from the desk. Only the standing instructions and your notes come back.";return}
 if(a==="ask"){desk.talk+=3;dmsg="A question and its answer: 3 more pages."}
 else if(a==="file"){desk.file+=8;dmsg="The file is on the desk now, and stays for the rest of the conversation."}
 else if(a==="doc"){desk.file+=30;dmsg="A long document takes a lot of room and is re-read with every later message."}
 else if(a==="run"){desk.res+=6;dmsg="Command output lands on the desk too."}
 proc+=deskTot();
 if(deskTot()>85){const was=deskTot();desk.talk=0;desk.res=0;desk.file=Math.min(desk.file,10);desk.sum=8;dmsg="The desk was nearly full ("+was+" pages), so the program tidied up: the conversation became a short summary. Some detail is lost when this happens."}}
/* 8: loop */
const LOOP=[
 {p:["you","H"],t:"You ask",d:"You type: \"Why is the login test failing?\"",s:null},
 {p:["H","model"],t:"The harness packs everything up",d:"It adds its standing instructions and a list of tools the model may ask for, then sends it all to the model.",s:["Instructions","Tool list","Your question"]},
 {p:["model","H"],t:"The brain asks for something",d:"The model does not answer yet. It writes: \"Please read tests/login.test.js.\" It cannot open the file. It can only ask.",s:null},
 {p:["H","read","pc","read","H"],t:"The body does it",d:"Reading is allowed without asking you, so the harness opens the file on your computer and brings back what is in it.",s:null},
 {p:["H","model"],t:"Everything is sent again, plus the file",d:"The model kept nothing from the last step, so the harness sends the whole lot again with the file's contents added.",s:["Instructions","Tool list","Your question","The model's request","The file's contents"]},
 {p:["model","H","you"],t:"The brain asks to run a command",d:"\"Please run the tests.\" Running commands can change things, so the harness stops and asks you first. You say yes.",s:null},
 {p:["you","H","run","pc","run","H","model"],t:"The body runs it and reports back",d:"The tests run on your computer. Their output is added, and everything goes to the model once more.",s:["Instructions","Tool list","Your question","The model's request","The file's contents","Second request","Test output"]},
 {p:["model","H","you"],t:"The brain answers",d:"Now it has what it needs: \"The test expects a 30-minute timeout, but the code uses 15.\" The loop ends when the model stops asking for things.",s:null}];
const BARE=[{p:["you","model"],t:"You ask the model directly",d:"With no harness there is only a chat box. Your question goes straight to the model.",s:["Your question"]},{p:["model","you"],t:"It can only answer in words",d:"\"I can't see your files or run anything. Paste the test and the error message here and I'll take a look.\" A brain with no body: it can think and talk, and nothing else.",s:null}];
let s7={i:0,on:true,t0:0};
const NODE={you:[-6.4,0,0],H:[-2.7,0,0],model:[0,0,0],read:[1.9,1.9,0],edit:[2.6,.65,0],run:[2.6,-.65,0],search:[1.9,-1.9,0],pc:[6.2,0,0]};
/* 9: permissions */
let s8={mode:"manual",deny:false};
/* 10: notes */
let s9=false;
/* 11: doors */
const DOORS=[
 ["Ask questions, write, summarise, think something through","The Claude app: a chat","Open claude.ai in a browser, or the desktop or phone app. This is where almost everyone starts.","Explain what a context window is, as if I had never heard of AI."],
 ["Work with the same set of documents again and again","A Project inside the Claude app","A project keeps your files and standing instructions together, so every chat in it starts with them.","Using the files in this project, list the three decisions we still have to make."],
 ["Have Claude carry out a task with several steps for me","The Claude app, in a conversation where it can act","In the app, Claude can use tools: search the web, read your connected apps, work on files. You choose whether it asks before each action.","Find last quarter's sales figures in my connected drive and draft a one-page summary."],
 ["Change code in a project, and I like a visual interface","Claude Code in the desktop app (the Code tab)","Point it at a project folder. You see proposed changes side by side and approve them.","Explain what this project does and how to run its tests. Don't change anything yet."],
 ["Change code, and I live in VS Code","The Claude Code extension for VS Code","Claude works in a panel beside your editor and shows each change as a diff you accept or reject.","Look at the file I have open and tell me what could go wrong in it."],
 ["Change code, and I am at home in a terminal","Claude Code in the terminal","The original and most complete form. You type claude inside a project folder.","Explain what this project does and how to run its tests. Don't change anything yet."],
 ["Build Claude into my own software","The Claude API","For developers. You write the harness yourself, or use Anthropic's Agent SDK.","(This one starts with the developer documentation, not a prompt.)"]];
let s10=0;
/* 12: prompt builder */
const PB=[["goal","Say what you want done","Summarise the attached meeting notes.","What the task is"],["who","Say who it is for","The summary is for my manager, who was not in the meeting and has two minutes.","Who will read it and how much they know"],["good","Say what good looks like","Lead with decisions made, then open questions, then who does what by when.","What to put first and what to leave out"],["fmt","Say what form you want","Use three short headings and bullet points. No more than 150 words.","How long, and in what shape"],["chk","Ask it to check itself","At the end, list anything in the notes you were unsure how to read.","Whether it is allowed to admit doubt"]];
let s11={goal:true};
/* 13: checklist */
const DAY=[["Open the Claude app and ask about something you know well.","You learn how good, and how fallible, it is on ground you can judge."],["Ask a follow-up, then ask: \"what are you least sure about in that answer?\"","It will tell you where to double-check."],["Attach a document and ask one specific question about it.","Specific questions get specific answers. \"Summarise this\" gets a generic one."],["Start a new conversation for a new topic.","A clear desk: faster replies and less of your allowance used."],["Tell it how you like answers: short, with examples, in your language.","It follows instructions about style closely."],["Notice one thing it got wrong today, and how you spotted it.","Checking is your half of the work."],["If you write code: open a project in Claude Code and ask it to explain the project. Change nothing.","Reading is safe, and you see how it explores."],["Then ask for one small change and read the proposed edit before accepting.","Approving changes is how you stay in charge."]];
let s12={};
try{s12=JSON.parse(localStorage.getItem("clw-day")||"{}")||{}}catch(e){s12={}}
/* 14: quiz */
const QUIZ=[
 ["Claude answered your question well five messages ago. Where is that earlier part of the conversation kept?",["In the context window. It is sent again with every new message.","In Claude's permanent memory.","Nowhere. Claude only sees the latest message."],0,"The model keeps nothing between messages. The harness re-sends the whole conversation each time, which is also why long conversations cost more."],
 ["Claude Code edits a file on your laptop. Who actually changed the file?",["The model reached into your computer.","The harness (Claude Code) did, because the model asked and your rules allowed it.","Anthropic's servers."],1,"The model only writes text, including requests like \"edit this file\". The harness on your computer carries them out and can refuse."],
 ["Why can Claude give a confident answer that is wrong?",["It is lying on purpose.","It writes what is likely to come next, and likely is not the same as true.","It did not try hard enough."],1,"It is a very good predictor of text. Where the likely continuation is false, it can still write it fluently. That is why you check what matters."],
 ["You start a new conversation. What does Claude know about yesterday's?",["Everything. It remembers all your chats.","Nothing, except what is in a notes file or saved memory that loads at the start.","Only the last message."],1,"A new conversation starts with a clear desk plus the standing notes."],
 ["There is a folder Claude must never change, no exceptions. What is the reliable way?",["Tell Claude firmly at the start of each chat.","Write it in capital letters in the notes file.","Set a rule in the harness settings, so the harness blocks it."],2,"Instructions are read by the model and usually followed. Settings are enforced by the harness, which does not forget."]];
const ans={};

/* ---------- chapters ---------- */
const CH=[
{part:"What is this thing?",title:"AI, models and Claude, in two minutes",
 body:"<p>When people say <b>AI</b> today, they usually mean a program you can talk to in ordinary language. The part doing the talking is called a <b>language model</b>.</p><p><b>Claude</b> is a language model made by a company called Anthropic. You do not use the model directly. You use an app that has Claude inside: a chat window, or a coding assistant.</p><p>Before anything else, it helps to clear away what Claude is not. Tap each card.</p>",
 take:"Claude is a language model. You meet it through apps built around it.",
 deeper:"\"Large language model\", or LLM, is the full name: large because it was built from an enormous amount of text and has billions of internal settings. Claude comes in several sizes, from small and quick to large and more capable. The app picks one, or lets you pick.",
 ctl:()=>'<div class="jr-myth">'+[["It is a search engine","No. It does not look things up unless the app gives it a search tool. By default it answers from what it learned before it was released."],["It is a database of facts","No. Nothing is stored as a list of facts. It produces text that is likely to be right, which is usually right and sometimes not."],["It is a person, or thinks like one","No. It writes like a person because it learned from human writing. How far the similarity goes is an open question; treat it as a very capable tool."],["It learns from talking to me","No. The model does not change while you use it. Apps can save notes about you and show them to it next time, which is a different thing."]].map((m,i)=>'<button class="jr-card'+(mythOpen[i]?" open":"")+'" data-j="myth:'+i+'"><b>'+h(m[0])+"</b><span>"+(mythOpen[i]?h(m[1]):"Tap to check")+"</span></button>").join("")+"</div>",
 act:a=>{mythOpen[+a.split(":")[1]]=true}},

{part:"What is this thing?",title:"It finishes sentences",
 body:"<p>Here is the whole trick. A language model looks at some text and works out which word is likely to come next. Then it adds that word and does it again. And again.</p><p>The tall bar is the word it thinks is most likely. <b>Click a bar</b>, or one of the buttons, to choose the next word yourself. Try the shortest bar once and see what happens to the sentence.</p><p>Drag the picture to turn it.</p>",
 take:"Every answer you get from Claude was written this way: one piece at a time, each chosen because it was likely.",
 deeper:"The model does not always take the top word. A setting called temperature controls how often it takes a less likely one. That bit of chance makes writing feel natural, and is why asking the same thing twice can give two different answers. Also, the pieces are not quite words. They are tokens, which you will meet two steps from now.",
 build:()=>{cam(.45,1.22,13.5,0,2.3,0);const o=s1opts(s1);add(at(box(9.5,.12,3.4,C.floor),0,-.06,0));
  add(at(label(s1text()+(o?" ...":""),{size:.62}),0,5.9,0));
  if(o)o.forEach((c,i)=>{const hh=.35+c[1]/100*4.2,b=at(box(1.5,hh,1.5,i?C.blue:C.accent,i?{}:glow(C.accent)),(i-1)*2.9,hh/2,0);b.userData={a:"pick:"+i};add(b);G.picks.push(b);add(at(label(c[0]+"  "+c[1]+"%",{size:.5,color:i?"#ece8df":"#f0a184"}),(i-1)*2.9,hh+.5,0))});
  else add(at(label("sentence finished",{size:.5,color:"#8cc08f"}),0,2.2,0));
  G.click=u=>{CH[cur].act(u.a);redraw()}},
 ctl:()=>{const o=s1opts(s1);return'<div class="b-sent">'+h(s1text())+(o?'<span class="b-cur">▌</span>':"")+"</div>"+(o?'<div class="b-acts row">'+o.map((c,i)=>'<button class="btn" data-j="pick:'+i+'">'+h(c[0])+' <span class="num" style="color:var(--muted)">'+c[1]+"%</span></button>").join("")+"</div>":"")+'<p class="b-note">'+h(o?(s1note||"The numbers are how likely the model thinks each word is."):(s1note+" Finished: the whole sentence was built one word at a time."))+'</p><div class="b-acts"><button class="btn primary" data-j="auto"'+(o?"":" disabled")+'>Let the model choose</button><button class="btn quiet" data-j="reset">Start again</button></div>'},
 act:a=>{if(a==="reset"){s1=[];s1note=""}else if(a==="auto"){const o=s1opts(s1);if(!o)return;let r=Math.random()*o.reduce((x,c)=>x+c[1],0),i=0;while(i<o.length-1&&(r-=o[i][1])>0)i++;s1pick(i)}else s1pick(+a.split(":")[1])}},

{part:"What is this thing?",title:"How it learned to do that",
 body:"<p>Nobody wrote rules for which word comes next. The model learned it by practice.</p><p>Picture a huge machine with billions of small dials. At first every dial is set at random, so its guesses are nonsense. Then it is shown a sentence with the last word hidden, and it guesses. If the guess is wrong, every dial is nudged a tiny bit toward the right answer. Repeat that across a vast amount of text.</p><p><b>Press \"Read more text\"</b> and watch two things: the guesses for the missing word, and the connections in the picture. Strong connections turn coral; unhelpful ones fade.</p>",
 take:"The model's knowledge is the final position of its dials. It was trained once, and then the dials were frozen.",
 deeper:"The dials are called parameters or weights, and this process is called training. Because the dials are frozen afterward, chatting with Claude does not teach it anything, and it knows nothing that happened after its training text was collected. After the reading stage, the model gets further training to behave as a helpful, careful assistant. Real models have many more layers than this picture.",
 build:()=>{cam(.25,1.3,16.5,1.1,0,0);const L=[4,6,6,3],X=[-4.8,-1.6,1.6,4.8],pos=[];let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};const f=s2/100,p=s2p();
  L.forEach((k,li)=>{pos.push([]);for(let i=0;i<k;i++){const y=(i-(k-1)/2)*1.25,z=(li%2?.5:-.5);pos[li].push(V(X[li],y,z));if(li<3)add(at(ball(.2,C.muted),X[li],y,z))}});
  for(let li=0;li<3;li++)pos[li].forEach(a=>pos[li+1].forEach(b=>{const w=rnd(),strong=w>.72,op=(.1+rnd()*.22)*(1-f)+(strong?.95:.03)*f;add(seg(a,b,strong&&f>.15?C.accent:C.muted,op))}));
  p.forEach((c,i)=>{const r=.18+c[1]/100*.55;add(at(ball(r,i?C.blue:C.accent,i?{}:glow(C.accent)),X[3],pos[3][i].y,pos[3][i].z));add(at(label(c[0]+" "+c[1]+"%",{size:.5}),X[3]+2.1,pos[3][i].y,pos[3][i].z))});
  add(at(label("The sky is ___",{size:.55}),X[0]-.4,3.3,0))},
 ctl:()=>{const p=s2p();return'<div class="b-sent" style="min-height:0">The sky is ___</div>'+bars(p.map((c,i)=>[c[0],c[1],!i]))+'<p class="b-note"><b class="num">Text read: '+s2+"%.</b> "+(s2===0?"Nothing read yet. The dials are random, so the guesses are random.":s2<100?"The dials are settling. Wrong guesses are getting rarer.":"Trained. The dials are now frozen. Using the model does not change them.")+'</p><div class="b-acts"><button class="btn primary" data-j="more"'+(s2>=100?" disabled":"")+'>Read more text</button><button class="btn quiet" data-j="reset">Start over</button></div>'},
 act:a=>{s2=a==="reset"?0:Math.min(100,s2+20)}},

{part:"What is this thing?",title:"Text is cut into pieces called tokens",
 body:"<p>The model does not see letters, or even whole words. Before anything else happens, text is cut into small pieces called <b>tokens</b>. A short, common word is one token. A long or unusual word becomes several.</p><p>Type something on the right and watch it being cut.</p><p>Tokens are worth knowing about because everything is counted in them: how much the model can look at in one go, how much you may use in a day, and what it costs.</p>",
 take:"Tokens are the unit. More text in or out means more tokens.",
 deeper:"As a rough guide, a page of English is several hundred tokens. Code, numbers and languages other than English usually take more tokens for the same amount of text. The cutting shown here is a drawing of the idea, not Claude's real method.",
 ctl:()=>{const parts=[];(s3txt.match(/\s+|[A-Za-z0-9']+|[^\sA-Za-z0-9']/g)||[]).forEach(w=>{if(/^\s+$/.test(w))return;if(/^[A-Za-z0-9']+$/.test(w)&&w.length>6){for(let i=0;i<w.length;i+=4)parts.push(w.slice(i,i+4))}else parts.push(w)});const col=["#5b6ee1","#0f9d8f","#c4623a","#a678d6","#3f8f6a","#d6893c"];
  return'<label for="jr-tok" class="b-lab">Type anything</label><input id="jr-tok" type="text" value="'+h(s3txt)+'"><div class="b-toks">'+parts.map((p,i)=>'<span style="border-color:'+col[i%6]+'">'+h(p)+"</span>").join("")+'</div><p class="b-note"><b class="num">'+parts.length+" pieces</b> from "+(s3txt.trim().match(/\S+/g)||[]).length+" words.</p>"},
 act:()=>{}},

{part:"What is this thing?",title:"Meaning becomes a place on a map",
 body:"<p>How can a machine that only handles numbers deal with meaning? By turning every piece of text into a position, like a pin on a map. Words used in similar ways end up close together.</p><p>The picture is a tiny version of that map. <b>Click a word</b> to see its nearest neighbours. Then try <b>mouse</b>: it sits between the animals and the software words, because it is used both ways.</p><p>Drag to turn the map around.</p>",
 take:"To the model, similar meaning is literally closeness. That is how it can handle a word it has seen used in a thousand different ways.",
 deeper:"These positions are called embeddings. This map has three directions so you can look at it; a real one has thousands. A word's position also shifts with the words around it: \"mouse\" moves toward the animals after \"the cat chased the\", and toward software after \"click the\".",
 build:()=>{cam(.6,1.15,16,0,.6,0,true);const a=WORDS.find(x=>x[0]===s4),nn=near(s4);
  WORDS.forEach(w=>{const on=w[0]===s4,nb=nn.indexOf(w[0])>=0,b=at(ball(on?.26:.17,WCOL[w[4]],on||nb?glow(WCOL[w[4]]):{}),w[1],w[2],w[3]);b.userData={a:"w:"+w[0]};add(b);G.picks.push(b);const l=at(label(w[0],{size:on?.56:.42,color:on||nb?"#ffffff":"#bdb7aa"}),w[1],w[2]+.48,w[3]);l.userData={a:"w:"+w[0]};add(l);G.picks.push(l);if(nb)add(seg(V(a[1],a[2],a[3]),V(w[1],w[2],w[3]),C.accent,.9))});
  G.click=u=>{CH[cur].act(u.a);redraw()}},
 ctl:()=>{const a=WORDS.find(x=>x[0]===s4);return'<div class="b-sent" style="min-height:0">'+h(s4)+'</div><p class="b-note" style="font-size:15px;color:var(--ink)">Closest to it: <b>'+near(s4).join(", ")+"</b>.</p>"+(a[4]===4?'<p class="b-note">This word has two common meanings, so it sits between two groups.</p>':'<p class="b-note">It belongs with the '+WGRP[a[4]]+" words.</p>")+'<div class="b-acts row">'+["cat","bread","bug","happy","mouse","python"].map(w=>'<button class="btn'+(w===s4?" primary":"")+'" data-j="w:'+w+'">'+w+"</button>").join("")+"</div>"},
 act:a=>{s4=a.split(":")[1]}},

{part:"What is this thing?",title:"It looks back at everything it was given",
 body:"<p>To choose the next word, the model does not just look at the last word. It looks back over <b>all</b> the text it was given and weighs which parts matter most right now. This weighing is called <b>attention</b>.</p><p>In the sentence on the right, what does \"it\" refer to? The arcs show where the model looks to decide. Thicker means more weight.</p><p>Now press <b>Change \"big\" to \"small\"</b>. One word changes at the end, and the meaning of \"it\" flips.</p>",
 take:"Claude's answer depends on everything in front of it. Change what is in front of it and you change the answer. This is the single most useful thing to understand about using it.",
 deeper:"This mechanism is the core of the design called the transformer, which is the T in GPT and the basis of Claude. A real model runs many such weighings at once, in many layers, over tokens. The weights shown here are invented to illustrate the idea.",
 build:()=>{cam(0,1.32,19.5,0,1.7,0);const tk=s5tok(),w=s5w(),ls=tk.map((t,i)=>{const on=i===s5.f;return label(t,{size:.66,bg:on?"#d97757":"#2e2c27",color:on?"#1b1a17":"#ece8df"})}),tot=ls.reduce((a,l)=>a+l.scale.x+.22,-.22),xs=[];let cx=-tot/2;
  ls.forEach((l,i)=>{xs.push(cx+l.scale.x/2);at(l,xs[i],0,0);l.userData={a:"f:"+i};add(l);G.picks.push(l);cx+=l.scale.x+.22});const X=i=>xs[i];
  if(w)Object.keys(w).forEach(k=>{const i=+k,p=w[k]/100,d=Math.abs(i-s5.f);add(arcTube(V(X(s5.f),.4,0),V(X(i),.4,0),1.2+d*.75,p>.3?C.accent:C.blue,.03+.13*p));if(p>=.15)add(at(label(w[k]+"%",{size:.46,color:p>.3?"#f0a184":"#7fc8d8"}),(X(s5.f)+X(i))/2,1.25+d*.4,0))});
  G.click=u=>{CH[cur].act(u.a);redraw()}},
 ctl:()=>{const tk=s5tok(),w=s5w();let top="";if(w){const k=Object.keys(w).sort((a,b)=>w[b]-w[a])[0];top=tk[+k]+" ("+w[k]+"%)"}
  return'<div class="b-sent" style="min-height:0;font-size:15px">'+tk.map((t,i)=>i===s5.f?'<mark class="jr-mk">'+h(t)+"</mark>":h(t)).join(" ")+'.</div><p class="b-note" style="font-size:15px;color:var(--ink)">'+(w?"To work out \""+h(tk[s5.f])+"\", the model leans most on: <b>"+h(top)+"</b>.":"For this word the weights are spread thinly. Try \"it\".")+'</p><div class="b-acts row"><button class="btn'+(s5.f===9?" primary":"")+'" data-j="f:9">Look from "it"</button><button class="btn'+(s5.f===12?" primary":"")+'" data-j="f:12">Look from "'+(s5.small?"small":"big")+'"</button><button class="btn'+(s5.f===4?" primary":"")+'" data-j="f:4">Look from "fit"</button></div><div class="b-acts"><button class="btn" data-j="swap">Change "'+(s5.small?"small":"big")+'" to "'+(s5.small?"big":"small")+'"</button></div>'},
 act:a=>{if(a==="swap")s5.small=!s5.small;else s5.f=+a.split(":")[1]}},

{part:"From a brain to a worker",title:"The desk: everything it can see right now",
 body:"<p>You have seen that the model works from the text in front of it. That space has a name, the <b>context window</b>, and a size. Think of it as a desk.</p><p>On the desk go your messages, Claude's replies, any file it opened and any document you pasted. The glass box in the picture is the edge of the desk.</p><ul><li><b>The whole desk is re-read for every message.</b> The model keeps nothing between messages, so everything is sent again each time.</li><li><b>A new conversation clears the desk.</b></li><li><b>When the desk is nearly full, it gets tidied</b> into a short summary, and some detail is lost.</li></ul><p>Use the buttons and watch the stack grow.</p>",
 take:"If something is not on the desk, Claude does not know it. If too much is on the desk, replies get slower and use up more of your allowance.",
 deeper:"Current Claude models have a context window of about a million tokens, which is a very large desk. Claude Code tidies up well before that by default, to keep long sessions affordable. The tidying is called compaction. The \"pages read so far\" number is what your usage limit counts.",
 build:()=>{cam(.7,1.2,15,1.2,2.5,0);add(at(box(5.2,.14,5.2,C.floor),0,-.07,0));
  add(at(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.4,5,3.4)),new T.LineBasicMaterial({color:C.ink,transparent:true,opacity:.45})),0,2.5,0));
  add(at(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.5,.02,3.5)),new T.LineBasicMaterial({color:C.warn})),0,4.25,0));add(at(label("tidy-up line",{size:.36,color:"#e0a458"}),-3.1,4.25,0));
  let y=0,ly=-9;Object.keys(desk).forEach(k=>{const v=desk[k];if(!v)return;const hh=v/100*5,my=Math.max(y+hh/2,ly+.6);ly=my;add(at(box(3.2,hh,3.2,KIND[k][1]),0,y+hh/2,0));const lb=label(KIND[k][0]+" "+v,{size:.4});add(at(lb,2.1+lb.scale.x/2,my,0));add(seg(V(1.62,y+hh/2,1.6),V(2.05,my,0),KIND[k][1],.9));y+=hh});
  add(at(label(deskTot()+" of 100 pages",{size:.56}),0,5.7,0))},
 ctl:()=>'<div class="b-deskh"><div class="big num">'+deskTot()+' <small>of 100 pages on the desk</small></div><div class="num b-proc">'+proc+' pages read so far</div></div><div class="bar">'+Object.keys(desk).map(k=>desk[k]?'<i style="width:'+desk[k]+"%;background:"+KIND[k][2]+'"></i>':"").join("")+'</div><p class="b-msg">'+h(dmsg)+'</p><div class="b-acts row"><button class="btn" data-j="ask">Ask a question</button><button class="btn" data-j="file">Claude reads a file</button><button class="btn" data-j="doc">Paste a long document</button><button class="btn" data-j="run">Claude runs a command</button><button class="btn primary" data-j="new">Start a new conversation</button></div>',
 act:a=>deskDo(a)},

{part:"From a brain to a worker",title:"A brain needs a body: the harness",
 body:"<p>So far the model can do exactly one thing: write text. It cannot open a file, run a program or look anything up. It is a brain with no hands.</p><p>To do real work, the brain is placed inside a program that acts for it. That program is called the <b>harness</b>. Claude Code and the Claude desktop app are harnesses. In the picture the model is the glowing ball in the middle, and the harness is the ring around it, carrying the <b>tools</b>.</p><p>The model says what it would like done. The harness decides whether that is allowed, does it, and reports back. A model working in this ask, act, look again loop is called an <b>agent</b>.</p><p><b>Step through one task.</b> Then press \"Take the harness away\" and ask the same question.</p>",
 take:"Claude the agent is two things working together: a model that thinks in text, and a harness that acts on your computer under your rules.",
 deeper:"A \"coding agent\" is an agent whose tools are for software work: read and edit files, run commands, search code. The same model with different tools is a research assistant or a spreadsheet helper. Everything the harness sends to the model each time (its instructions, the tool list, the conversation, tool results) is what fills the context window from the last step.",
 build:()=>{cam(0,1.36,17,0,.1,0);const st=(s7.on?LOOP:BARE)[s7.i],P=k=>V(NODE[k][0],NODE[k][1],NODE[k][2]),end=st.p[st.p.length-1];
  add(at(box(1.5,1.5,1.5,C.blue,end==="you"?glow(C.blue):{}),NODE.you[0],0,0));add(at(label("You",{size:.6}),NODE.you[0],1.5,0));
  add(at(ball(.95,C.accent,glow(C.accent)),0,0,0));add(at(label("Model: the brain",{size:.5}),0,-1.55,0));
  if(s7.on){add(new T.Mesh(new T.TorusGeometry(2.7,.11,12,64),mat(C.ink,{transparent:true,opacity:.85})));add(at(label("Harness: the body",{size:.55}),0,3.5,0));
   [["read","Read"],["edit","Edit"],["run","Run"],["search","Search"]].forEach(t=>{const n=NODE[t[0]];add(at(box(.5,.5,.5,st.p.indexOf(t[0])>=0?C.yellow:C.muted,st.p.indexOf(t[0])>=0?glow(C.yellow):{}),n[0],n[1],n[2]));add(at(label(t[1],{size:.4}),n[0]+1,n[1],n[2]));add(seg(P(t[0]),P("pc"),C.line,.5))});
   add(at(box(1.6,1.6,1.6,C.teal,st.p.indexOf("pc")>=0?glow(C.teal):{}),NODE.pc[0],0,0));add(at(label("Your computer",{size:.5}),NODE.pc[0],1.55,0));
   add(seg(P("you"),P("H"),C.line,.8));add(seg(P("H"),P("model"),C.line,.8))}
  else add(seg(P("you"),P("model"),C.line,.8));
  const pk=add(ball(.24,C.yellow,glow(C.yellow))),pts=st.p.map(P),n=pts.length-1,per=calm?1:520;
  G.tick=now=>{const u=Math.min(n,(now-s7.t0)/per),i=Math.min(n-1,Math.floor(u));pk.position.lerpVectors(pts[i],pts[i+1],Math.min(1,u-i))}},
 ctl:()=>{const L=s7.on?LOOP:BARE,st=L[s7.i];return'<div class="b-step" style="border:none;margin:0;padding:0;min-height:140px"><span class="step">Step '+(s7.i+1)+" of "+L.length+(s7.on?"":" · no harness")+"</span><h4>"+h(st.t)+"</h4><p>"+h(st.d)+"</p>"+(st.s?'<div class="b-sentl">Sent to the model this time: '+st.s.map((x,i)=>'<span class="b-chip'+(i===st.s.length-1?" new":"")+'">'+h(x)+"</span>").join("")+"</div>":"")+'</div><div class="b-acts"><button class="btn primary" data-j="next"'+(s7.i>=L.length-1?" disabled":"")+'>Next step</button><button class="btn quiet" data-j="back"'+(s7.i?"":" disabled")+'>Back</button><button class="btn quiet" data-j="reset">Start again</button></div><div class="b-acts"><button class="btn" data-j="toggle">'+(s7.on?"Take the harness away":"Put the harness back")+"</button></div>"},
 act:a=>{if(a==="next")s7.i++;else if(a==="back")s7.i--;else if(a==="reset")s7.i=0;else if(a==="toggle"){s7.on=!s7.on;s7.i=0}s7.t0=Date.now()}},

{part:"From a brain to a worker",title:"Staying in charge: permissions",
 body:"<p>Because the harness does all the acting, the harness is also where the brakes are. You decide how much it may do without asking.</p><ul><li><b>Looking is free.</b> Reading files and searching change nothing, so they are not asked about.</li><li><b>Changing things is controlled.</b> Editing files and running commands are either asked about each time, or checked automatically, depending on the mode you choose.</li><li><b>Some things can be forbidden outright</b> with a rule in the settings.</li></ul><p>Pick a mode on the right, switch the rule on and off, and see what happens to each request.</p>",
 take:"An instruction in a message is a request to the model. A rule in the settings is enforced by the harness. Use the second for anything with no exceptions.",
 deeper:"In Claude Code the ask-first mode is called Manual and the checked mode is called Auto, where a second model reviews each action and blocks risky ones. There is also Plan mode, where Claude may only read and propose until you approve. The rule shown here is called a deny rule.",
 ctl:()=>{const m=s8.mode,d=s8.deny,V2=(t,c)=>'<span class="badge '+c+'">'+t+"</span>",run=V2("Runs","ok"),askv=V2("Asks you first","pend"),no=V2("Blocked","no"),wait=V2("Waits for your approval of the plan","pend"),rev=V2("Runs, after an automatic check","ok");
  const rows=[["Read a file",run],["Edit a file",m==="manual"?askv:m==="auto"?rev:wait],["Run the tests",m==="manual"?askv:m==="auto"?rev:wait],["Edit a file in the payments folder",d?no:m==="manual"?askv:m==="auto"?rev:wait],["Delete a whole folder of files",m==="manual"?askv:m==="auto"?V2("Blocked by the automatic check","no"):wait]];
  return'<div class="b-acts row">'+[["manual","Ask me first"],["auto","Check automatically"],["plan","Plan only"]].map(x=>'<button class="btn'+(m===x[0]?" primary":"")+'" data-j="m:'+x[0]+'">'+x[1]+'</button>').join("")+'</div><label class="jr-chk"><input type="checkbox" id="jr-deny" data-jc="deny"'+(d?" checked":"")+'> Rule in the settings: never edit the payments folder</label><table class="jr-tab">'+rows.map(r=>"<tr><td>"+r[0]+"</td><td>"+r[1]+"</td></tr>").join("")+"</table>"},
 act:a=>{if(a==="deny")s8.deny=!s8.deny;else s8.mode=a.split(":")[1]}},

{part:"From a brain to a worker",title:"Why it forgets, and how notes fix that",
 body:"<p>Each conversation starts with a clear desk, and the model's dials are frozen. Put those two facts together and you get the thing that surprises every newcomer: <b>Claude does not remember yesterday.</b></p><p>The fix is simple. Anything it should always know is written in a notes file, and the harness puts that file on the desk at the start of every conversation.</p><ul><li>In Claude Code the project notes file is called <b>CLAUDE.md</b>.</li><li>In the Claude app, <b>memory</b> and <b>project instructions</b> do the same job.</li><li>Notes take up desk space in every conversation, so keep them short and specific.</li></ul><p>Compare the same request with and without notes.</p>",
 take:"If you catch yourself repeating an instruction in every chat, it belongs in the notes.",
 deeper:"Good notes hold what Claude could not work out for itself: the exact command to run the tests, a decision the team made, a trap to avoid. Long descriptions of things it can simply read are wasted space. And notes are still read by the model, so for hard limits use a settings rule as in the previous step.",
 ctl:()=>'<div class="b-acts row"><button class="btn'+(s9?"":" primary")+'" data-j="n:0">Without notes</button><button class="btn'+(s9?" primary":"")+'" data-j="n:1">With a notes file</button></div><div class="jr-chat">'+(s9?'<div class="jr-sys">On the desk before you type: notes file — "Run tests with: pnpm test. Never edit files in migrations/."</div><div class="jr-u">run the tests</div><div class="jr-c">Running pnpm test... 42 passed.</div>':'<div class="jr-sys">On the desk before you type: nothing about this project.</div><div class="jr-u">run the tests</div><div class="jr-c">I don\'t know how tests are run here. Let me look... (reads three files) ...it seems to be pnpm test. Running it now.</div><div class="jr-sys">Tomorrow, in a new conversation, it will have to find this out again.</div>')+"</div>",
 act:a=>{s9=a==="n:1"}},

{part:"Your first week with Claude",title:"The Claude family: which door do I use?",
 body:"<p>\"Claude\" is one model family reached through several doors. They all have the same brain inside. What differs is the body around it: which tools it has and where it works.</p><p>Choose what you want to do, and see which door fits and what to type first.</p><p>Two more words you will meet:</p><ul><li><b>Models.</b> Claude comes in sizes, from Haiku (small, quick) through Sonnet and Opus to Fable (largest). Bigger is more capable and uses your allowance faster. The default is a sensible start.</li><li><b>Plans.</b> There is a free plan for chat. The coding tools need a paid plan.</li></ul>",
 take:"Start in the Claude app with plain chat. Move to the other doors when you have a task that needs them.",
 deeper:"As of December 2026 the model line-up is Haiku 5.5, Sonnet 5.5, Opus 5.5 and Fable 5.2, and the plans are Free, Pro, Max, Ultra, Team and Enterprise. All the doors draw on the same usage allowance. Products change often, so check claude.com for the current picture.",
 ctl:()=>{const d=DOORS[s10];return'<label for="jr-door" class="b-lab">I want to...</label><select id="jr-door" data-jc="door">'+DOORS.map((x,i)=>'<option value="'+i+'"'+(i===s10?" selected":"")+">"+h(x[0])+"</option>").join("")+'</select><div class="jr-door"><span class="step">Use this</span><h4>'+h(d[1])+"</h4><p>"+h(d[2])+'</p><span class="step">A first thing to type</span><div class="jr-u" style="margin:6px 0 0">'+h(d[3])+"</div></div>"},
 act:(a,v)=>{s10=+v}},

{part:"Your first week with Claude",title:"How to ask",
 body:"<p>You now know why asking well matters: Claude works from what is on the desk, and weighs all of it. Whatever you leave out, it has to guess.</p><p>A good request is not clever wording. It is the things a new colleague would need to know. Switch the parts on and off and watch two things: the request itself, and the list of what Claude still has to guess.</p>",
 take:"If a capable stranger could not do the task from your message alone, neither can Claude. Add what is missing.",
 deeper:"Three more habits that pay off. Put long material first and your question after it. Give an example of what you want when the format matters. And when a result is off, say what was wrong and ask again in the same conversation; after two failed tries, start a fresh one with a better request.",
 ctl:()=>{const on=PB.filter(p=>s11[p[0]]),off=PB.filter(p=>!s11[p[0]]);return'<div class="jr-pb">'+PB.map(p=>'<label class="jr-chk"><input type="checkbox" data-jc="pb:'+p[0]+'"'+(s11[p[0]]?" checked":"")+"> "+h(p[1])+"</label>").join("")+'</div><div class="jr-u" style="max-width:none;margin:10px 0 0;white-space:pre-wrap">'+(on.length?h(on.map(p=>p[2]).join("\n")):"(an empty message)")+'</div><p class="b-note" style="color:var(--ink);font-size:14.5px"><b>Claude still has to guess:</b> '+(off.length?h(off.map(p=>p[3].toLowerCase()).join("; "))+".":"very little. This is a request a stranger could act on.")+"</p>"},
 act:a=>{const k=a.split(":")[1];s11[k]=!s11[k]}},

{part:"Your first week with Claude",title:"Your first day, step by step",
 body:"<p>Reading about it only goes so far. Here is a first day that builds the right instincts, in order. Each step says why it is worth doing.</p><p>Tick them off as you go. Your ticks are kept in this browser.</p><p>When you have done the first six, the <b>Simulator</b> tab shows a coding agent at work, step by step, with its desk visible the whole time.</p>",
 take:"The skill is not prompting tricks. It is knowing what Claude can see, what it may do, and how you will check the result.",
 deeper:"A good second week: put your standing preferences into memory or a notes file, try a Project with a few documents, and in Claude Code run the /context command to look at the real desk.",
 ctl:()=>{const done=DAY.filter((d,i)=>s12[i]).length;return'<div class="num b-note" style="margin:0 0 6px"><b>'+done+" of "+DAY.length+"</b> done</div>"+DAY.map((d,i)=>'<label class="jr-day'+(s12[i]?" done":"")+'"><input type="checkbox" data-jc="day:'+i+'"'+(s12[i]?" checked":"")+"><span><b>"+h(d[0])+"</b><br>"+h(d[1])+"</span></label>").join("")},
 act:a=>{const k=a.split(":")[1];s12[k]=!s12[k];try{localStorage.setItem("clw-day",JSON.stringify(s12))}catch(e){}}},

{part:"Your first week with Claude",title:"Check yourself",wide:true,
 body:"",take:"",deeper:"",
 ctl:()=>{const n=Object.keys(ans).length,score=Object.keys(ans).filter(i=>ans[i]===QUIZ[i][2]).length;
  return'<h3 class="jr-h">Five things to remember</h3><div class="b-five"><div><b>1</b>Claude writes what is likely, one piece at a time. Likely is usually right and sometimes not. Check what matters.</div><div><b>2</b>It sees only what is on the desk. If it matters, put it there.</div><div><b>3</b>The whole conversation is re-read every time. New topic, new conversation.</div><div><b>4</b>The model thinks; the harness acts, under your rules. Read what it asks to do.</div><div><b>5</b>What should last goes in the notes. What must never happen goes in the settings.</div></div>'
  +'<h3 class="jr-h">Five questions</h3><div class="b-quizw">'+QUIZ.map((q,i)=>'<div class="b-q"><h4>'+(i+1)+". "+h(q[0])+"</h4>"+q[1].map((o,j)=>{const a=ans[i]!==undefined,cls=a?(j===q[2]?" right":(ans[i]===j?" wrong":"")):"";return'<button class="b-opt'+cls+'" data-j="q:'+i+":"+j+'"'+(a?" disabled":"")+">"+h(o)+"</button>"}).join("")+(ans[i]!==undefined?'<p class="b-exp">'+(ans[i]===q[2]?"Correct. ":"Not quite. ")+h(q[3])+"</p>":"")+"</div>").join("")+(n===QUIZ.length?'<p class="b-score"><b class="num">'+score+" of "+QUIZ.length+"</b> "+(score>=4?"You have the basics. Open the Simulator next.":"Go back over the steps you missed, then try again.")+' <button class="btn quiet" data-j="qreset">Try again</button></p>':"")+"</div>"
  +'<h3 class="jr-h">Words you will hear</h3><dl class="b-gloss">'+[["Model (LLM)","The part that reads text and writes text. Claude is a model."],["Training","The practice stage in which the model's dials were set. It is finished before you ever use it."],["Parameters","The dials. Their final positions are everything the model knows."],["Token","A small piece of text. The unit for sizes, limits and prices."],["Embedding","The position given to a piece of text on the map of meaning."],["Attention","The model weighing which earlier text matters for the next word."],["Prompt","What you send to the model: your message and anything attached."],["Context window","Everything the model can see right now. The desk."],["Harness","The program around the model that sends messages, runs tools and applies rules."],["Tool","An action the harness performs when the model asks: read a file, run a command."],["Agent","A model working in a loop with tools until a task is done."],["Coding agent","An agent whose tools are for software work."],["Permission mode","How much the harness lets the agent do without asking you."],["Compaction","Tidying a full desk by replacing the conversation with a summary."],["CLAUDE.md","The project notes file Claude Code loads at the start of every conversation."],["Usage limit","How much you can use in a period, counted in tokens read and written."]].map(g=>"<div><dt>"+g[0]+"</dt><dd>"+g[1]+"</dd></div>").join("")+"</dl>"
  +'<div class="b-acts row" style="margin-top:18px"><button class="btn primary" data-go2="simulator">Watch an agent work: the Simulator</button><button class="btn" data-go2="mixups">Terms that sound alike</button><button class="btn" data-go2="extend">Notes, rules and add-ons</button></div>'},
 act:a=>{if(a==="qreset"){Object.keys(ans).forEach(k=>delete ans[k])}else{const p=a.split(":");ans[+p[1]]=+p[2]}}}
];
const mythOpen={};

/* ---------- journey shell ---------- */
let cur=0,seen={};
try{const sv=JSON.parse(localStorage.getItem("clw-jr")||"{}");cur=Math.max(0,Math.min(CH.length-1,sv.i||0));seen=sv.seen||{}}catch(e){}
function save(){try{localStorage.setItem("clw-jr",JSON.stringify({i:cur,seen:seen}))}catch(e){}}
function redraw(){const ch=CH[cur],keep=document.activeElement&&document.activeElement.id;$("jr-ctl").innerHTML=ch.ctl();if(keep&&$(keep)){$(keep).focus();if($(keep).setSelectionRange&&$(keep).type==="text"){const n=$(keep).value.length;$(keep).setSelectionRange(n,n)}}if(ch.build&&G){clearRoot();const k=[G.th,G.ph,G.dist,G.auto];ch.build();G.th=k[0];G.ph=k[1];G.dist=k[2];G.auto=k[3]}}
function go(i){
 cur=Math.max(0,Math.min(CH.length-1,i));seen[cur]=1;save();const ch=CH[cur];let part="",nav="";
 CH.forEach((c,j)=>{if(c.part!==part){part=c.part;nav+='<div class="jr-part">'+h(part)+"</div>"}nav+='<button data-jgo="'+j+'" aria-current="'+(j===cur?"step":"false")+'" class="'+(seen[j]?"seen":"")+'"><i>'+(j+1)+"</i>"+h(c.title)+"</button>"});
 $("jr").innerHTML='<div class="jr-wrap"><nav class="jr-nav" aria-label="Steps">'+nav+'</nav><div class="jr-main"><label class="jr-sel"><span>Step</span><select data-jsel="1">'+CH.map((c,j)=>'<option value="'+j+'"'+(j===cur?" selected":"")+">"+(j+1)+". "+h(c.title)+"</option>").join("")+'</select></label>'
  +'<div class="jr-prog"><i style="width:'+((cur+1)/CH.length*100)+'%"></i></div><span class="step jr-st">'+h(ch.part)+" · step "+(cur+1)+" of "+CH.length+"</span><h2>"+h(ch.title)+"</h2>"
  +(ch.wide?'<div id="jr-ctl"></div>':'<div class="jr-grid"><div class="b-txt">'+ch.body+'</div><div class="card jr-stage">'+(ch.build?'<div id="jr-gl"></div>':"")+'<div id="jr-ctl"></div></div></div>')
  +(ch.take?'<div class="jr-take"><b>In one sentence</b>'+h(ch.take)+"</div>":"")+(ch.deeper?'<details class="jr-deep"><summary>One level deeper</summary><p>'+h(ch.deeper)+"</p></details>":"")
  +'<div class="jr-foot"><button class="btn" data-jgo="'+(cur-1)+'"'+(cur?"":" disabled")+'>Back</button><button class="btn primary" data-jgo="'+(cur+1)+'"'+(cur<CH.length-1?"":" disabled")+">Next: "+h(cur<CH.length-1?CH[cur+1].title:"done")+"</button></div></div></div>";
 $("jr-ctl").innerHTML=ch.ctl();
 if(ch.build){const g=glInit();if(g){$("jr-gl").appendChild(g.cv);size();clearRoot();ch.build();const hint=document.createElement("div");hint.className="jr-hint";hint.textContent="Drag to turn";$("jr-gl").appendChild(hint)}else $("jr-gl").innerHTML='<p class="b-note" style="margin:0 0 10px">The 3D picture could not start in this browser. Everything below still works.</p>'}
}
function init(){
 deskReset();proc=deskTot();dmsg="A new conversation. Six pages are on the desk before you say anything.";s7.t0=Date.now();
 const root=$("v-basics");
 root.addEventListener("click",e=>{
  const t=e.target.closest("[data-jgo],[data-j],[data-go2]");if(!t||t.disabled)return;
  if(t.dataset.jgo!==undefined){go(+t.dataset.jgo);const top=$("jr").getBoundingClientRect().top+window.scrollY-60;if(window.scrollY>top)window.scrollTo(0,top);return}
  if(t.dataset.go2){const b=document.querySelector('[data-view="'+t.dataset.go2+'"]');if(b)b.click();return}
  CH[cur].act(t.dataset.j);redraw()});
 root.addEventListener("change",e=>{const t=e.target;if(t.dataset.jsel){go(+t.value);return}if(t.dataset.jc){CH[cur].act(t.dataset.jc,t.value);redraw()}});
 root.addEventListener("input",e=>{if(e.target.id==="jr-tok"){s3txt=e.target.value;redraw()}});
 document.addEventListener("click",e=>{if(e.target.closest('[data-view="basics"]'))setTimeout(size,0)});
 go(cur);
}
window.JOURNEY={init:init,_t:{go:go,CH:CH,gl:()=>G,cur:()=>cur}};
})();
