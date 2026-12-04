/* Start here: plain-language demos. All numbers in this file are made up to show an idea. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const h=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---- 1. next word ---- */
const START="The capital of France is";
const NEXT=[[["Paris",92],["a",4],["located",2]],[[",",48],[".",41],["and",6]],[["a",35],["which",30],["the",20]],[["city",71],["place",12],["town",9]],[["known",44],["famous",31],["loved",15]],[["for",88],["as",8],["to",2]],[["its",52],["the",30],["great",9]],[["art",33],["food",28],["museums",21]],[[".",80],[",",12],["and",6]]];
let nw=0;
function drawNext(){
 const words=NEXT.slice(0,nw).map(x=>x[0][0]);
 let text=START;words.forEach(w=>{text+=(/^[.,]$/.test(w)?"":" ")+w});
 const done=nw>=NEXT.length;
 $("b-next").innerHTML='<div class="b-sent">'+h(text)+(done?"":'<span class="b-cur">▌</span>')+"</div>"
  +(done?'<p class="b-note">Finished. Every word was chosen one at a time. Nothing was looked up; the model wrote what usually follows.</p>'
   :'<div class="b-cands">'+NEXT[nw].map((c,i)=>'<div class="b-cand'+(i?"":" top")+'"><span>'+h(c[0])+'</span><div class="b-barw"><i style="width:'+c[1]+'%"></i></div><span class="num">'+c[1]+"%</span></div>").join("")+'</div><p class="b-note">The model scores possible next words. It usually takes a likely one, and sometimes a less likely one, which is why the same question can get different answers.</p>')
  +'<div class="b-acts"><button class="btn primary" data-b="next"'+(done?" disabled":"")+'>Write the next word</button><button class="btn quiet" data-b="nextreset">Start again</button></div>';
}

/* ---- 2. the loop ---- */
const LOOP=[
 {on:["you"],t:"You ask",d:"You type: \"Why is the login test failing?\"",sent:null},
 {on:["har","mod"],t:"The program packs everything up",d:"The program adds its own instructions and a list of tools the model may ask for, then sends it all to the model.",sent:["Instructions","Tool list","Your question"]},
 {on:["mod","har"],t:"The model asks for something",d:"The model does not answer yet. It replies: \"Please read the file tests/login.test.js.\" It cannot read the file itself. It can only ask.",sent:null},
 {on:["har","pc"],t:"The program does it",d:"Reading files is allowed without asking you, so the program opens the file on your computer.",sent:null},
 {on:["har","mod"],t:"Everything is sent again, plus the file",d:"The model keeps nothing between steps. So the program sends the whole lot again, now with the file's contents added.",sent:["Instructions","Tool list","Your question","The model's request","The file's contents"]},
 {on:["mod","har","you"],t:"The model asks to run a command",d:"\"Please run the tests.\" Running commands can change things, so the program stops and asks you first. You say yes.",sent:null},
 {on:["har","pc","mod"],t:"The program runs it and reports back",d:"The tests run on your computer. The output is added and everything is sent to the model once more.",sent:["Instructions","Tool list","Your question","The model's request","The file's contents","Second request","Test output"]},
 {on:["mod","you"],t:"The model answers",d:"Now it has what it needs: \"The test expects a 30-minute timeout, but the code uses 15.\" The loop ends when the model stops asking for things.",sent:null}
];
let lp=0;
function drawLoop(){
 const s=LOOP[lp],box=(id,title,sub)=>'<div class="b-box'+(s.on.indexOf(id)>=0?" on":"")+'"><b>'+title+"</b><span>"+sub+"</span></div>";
 $("b-loop").innerHTML='<div class="b-dia">'+box("you","You","Ask, approve, check")+'<div class="b-arr">⇄</div>'+box("har","The program","Claude Code or the desktop app. Sends, runs tools, enforces your rules")+'<div class="b-arr">⇄</div>'+box("mod","The model","Claude. Reads what it is sent, writes text back")+"</div>"
  +'<div class="b-dia2"><div class="b-arr v">⇅</div>'+box("pc","Your computer","Files, commands, connected tools")+"</div>"
  +'<div class="b-step"><span class="step">Step '+(lp+1)+" of "+LOOP.length+"</span><h4>"+h(s.t)+"</h4><p>"+h(s.d)+"</p>"+(s.sent?'<div class="b-sentl">Sent to the model this time: '+s.sent.map((x,i)=>'<span class="b-chip'+(i===s.sent.length-1?" new":"")+'">'+h(x)+"</span>").join("")+"</div>":"")+"</div>"
  +'<div class="b-acts"><button class="btn primary" data-b="loop"'+(lp>=LOOP.length-1?" disabled":"")+'>Next step</button><button class="btn quiet" data-b="loopback"'+(lp?"":" disabled")+'>Back</button><button class="btn quiet" data-b="loopreset">Start again</button></div>';
}

/* ---- 3. the desk ---- */
const CAP=100,KIND={base:["Standing instructions","#5b6ee1"],note:["Your notes file","#0f9d8f"],talk:["Conversation","#de5f7c"],file:["Files and documents","#dcb234"],res:["Command results","#c4623a"],sum:["Summary of earlier talk","#7d6bd0"]};
let desk,proc,msg;
function deskReset(){desk={base:4,note:2,talk:0,file:0,res:0,sum:0};msg="A new conversation. Six pages are on the desk before you say anything."}
const deskTot=()=>Object.keys(desk).reduce((a,k)=>a+desk[k],0);
function deskDo(a){
 if(a==="ask"){desk.talk+=3;msg="A question and its answer: 3 more pages."}
 else if(a==="file"){desk.file+=8;msg="The file is now on the desk, and stays there for the rest of the conversation."}
 else if(a==="doc"){desk.file+=30;msg="A long document takes a lot of room, and is re-read with every message after this."}
 else if(a==="run"){desk.res+=6;msg="Command output lands on the desk too."}
 else if(a==="new"){deskReset();msg="New conversation. Everything from the old one is gone from the desk. Only the standing instructions and your notes file come back."}
 if(a!=="new"){proc+=deskTot();
  if(deskTot()>85){const was=deskTot();desk.talk=0;desk.file=Math.min(desk.file,10);desk.res=0;desk.sum=8;msg="The desk was nearly full ("+was+" pages), so the program tidied up: the conversation was replaced by a short summary. Some detail is lost when this happens."}}
 drawDesk();
}
function drawDesk(){
 const t=deskTot();
 $("b-desk").innerHTML='<div class="b-deskh"><div class="big num">'+t+' <small>of '+CAP+' pages on the desk</small></div><div class="num b-proc">'+proc+" pages read by the model so far</div></div>"
  +'<div class="bar">'+Object.keys(desk).map(k=>desk[k]?'<i style="width:'+desk[k]+"%;background:"+KIND[k][1]+'" title="'+KIND[k][0]+'"></i>':"").join("")+"</div>"
  +'<ul class="legend num b-leg">'+Object.keys(desk).map(k=>'<li class="'+(desk[k]?"":"z")+'"><i style="background:'+KIND[k][1]+'"></i><span>'+KIND[k][0]+"</span><span>"+desk[k]+"</span></li>").join("")+"</ul>"
  +'<p class="b-msg">'+h(msg)+"</p>"
  +'<div class="b-acts row"><button class="btn" data-desk="ask">Ask a question</button><button class="btn" data-desk="file">Claude reads a file</button><button class="btn" data-desk="doc">Paste a long document</button><button class="btn" data-desk="run">Claude runs a command</button><button class="btn primary" data-desk="new">Start a new conversation</button></div>';
}

/* ---- 4. tokens ---- */
function drawTok(){
 const t=$("b-tokin").value,parts=[];
 (t.match(/\s+|[A-Za-z0-9']+|[^\sA-Za-z0-9']/g)||[]).forEach(w=>{if(/^\s+$/.test(w))return;if(/^[A-Za-z0-9']+$/.test(w)&&w.length>6){for(let i=0;i<w.length;i+=4)parts.push(w.slice(i,i+4))}else parts.push(w)});
 const col=["#5b6ee1","#0f9d8f","#c4623a","#a678d6","#3f8f6a","#d6893c"];
 $("b-tokout").innerHTML='<div class="b-toks">'+parts.map((p,i)=>'<span style="border-color:'+col[i%6]+'">'+h(p)+"</span>").join("")+'</div><p class="b-note"><b class="num">'+parts.length+" pieces</b> from "+(t.trim().match(/\S+/g)||[]).length+" words. This is a drawing of the idea, not the real way Claude splits text. The real pieces are called tokens, and everything (your limits, the size of the desk, the price) is counted in them.</p>";
}

/* ---- quiz ---- */
const QUIZ=[
 ["Claude answered your question well five messages ago. Where is that earlier part of the conversation kept?",["In the context window. It is sent again with every new message.","In Claude's permanent memory.","Nowhere. Claude only sees the latest message."],0,"The model keeps nothing between messages. The program re-sends the whole conversation each time, which is also why long conversations cost more."],
 ["Claude Code edits a file on your laptop. Who actually changed the file?",["The model reached into your computer.","The program (Claude Code) did, because the model asked and your rules allowed it.","Anthropic's servers."],1,"The model only writes text, including requests like \"edit this file\". The program on your computer carries them out and can refuse."],
 ["You start a new conversation. What does Claude know about yesterday's?",["Everything. It remembers all your chats.","Nothing, except what is written in a notes file or saved memory that loads at the start.","Only the last message."],1,"A new conversation starts with an empty desk plus the standing notes. If something should be known next time, it has to be written down where it will be loaded."],
 ["A conversation has become very long and each reply feels slower and uses up your allowance faster. Why?",["Claude is getting tired.","Every message makes the model re-read the entire conversation so far.","The internet connection is worse."],1,"Size grows with every turn and all of it is read again each time. Starting a fresh conversation for a new topic fixes this."],
 ["There is a folder Claude must never change, no exceptions. What is the reliable way?",["Tell Claude firmly at the start of each chat.","Write it in capital letters in the notes file.","Set a rule in the program's settings, so the program blocks it."],2,"Instructions are read by the model and usually followed. Settings are enforced by the program, which does not forget or get talked out of it."]
];
const ans={};
function drawQuiz(){
 const score=Object.keys(ans).filter(i=>ans[i]===QUIZ[i][2]).length,n=Object.keys(ans).length;
 $("b-quiz").innerHTML=QUIZ.map((q,i)=>'<div class="b-q"><h4>'+(i+1)+". "+h(q[0])+"</h4>"+q[1].map((o,j)=>{const a=ans[i]!==undefined,cls=a?(j===q[2]?" right":(ans[i]===j?" wrong":"")):"";return'<button class="b-opt'+cls+'" data-q="'+i+'" data-o="'+j+'"'+(a?" disabled":"")+">"+h(o)+"</button>"}).join("")+(ans[i]!==undefined?'<p class="b-exp">'+(ans[i]===q[2]?"Correct. ":"Not quite. ")+h(q[3])+"</p>":"")+"</div>").join("")
  +(n===QUIZ.length?'<p class="b-score"><b class="num">'+score+" of "+QUIZ.length+"</b> "+(score>=4?"You have the basics. Try the first scenario in the Simulator next.":"Read the sections above once more, then try again.")+' <button class="btn quiet" data-b="quizreset">Try again</button></p>':"");
}

function init(){
 proc=0;deskReset();proc=deskTot();
 drawNext();drawLoop();drawDesk();drawTok();drawQuiz();
 $("b-tokin").addEventListener("input",drawTok);
 $("v-basics").addEventListener("click",e=>{
  const t=e.target.closest("[data-b],[data-desk],[data-q]");if(!t)return;
  if(t.dataset.desk)return deskDo(t.dataset.desk);
  if(t.dataset.q!==undefined){ans[+t.dataset.q]=+t.dataset.o;return drawQuiz()}
  const b=t.dataset.b;
  if(b==="next"){nw++;drawNext()}else if(b==="nextreset"){nw=0;drawNext()}
  else if(b==="loop"){lp++;drawLoop()}else if(b==="loopback"){lp--;drawLoop()}else if(b==="loopreset"){lp=0;drawLoop()}
  else if(b==="quizreset"){Object.keys(ans).forEach(k=>delete ans[k]);drawQuiz()}
 });
}
window.BASICS={init:init};
})();
