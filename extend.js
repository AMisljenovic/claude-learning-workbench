/* Extend Claude workshop, and Bit the pixel companion. Token counts are illustrative. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const h=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const n=x=>Math.round(x).toLocaleString("en-US");
const SETSCOPE=[["project",".claude/settings.json (team, checked in)"],["user","~/.claude/settings.json (you, every project)"],["local",".claude/settings.local.json (you, this project)"]];
const setPath=s=>({project:".claude/settings.json",user:"~/.claude/settings.json",local:".claude/settings.local.json"}[s]);
const KIND={model:"Read by the model",prog:"Enforced by the program",access:"Gives access",deleg:"Delegates work",bundle:"Bundle"};

const ITEMS=[
{id:"claudemd",name:"CLAUDE.md",kind:"model",one:"Standing instructions Claude reads at the start of every session.",
 opts:[{k:"scope",l:"Level",c:[["project","./CLAUDE.md (team, checked in)"],["user","~/.claude/CLAUDE.md (you, every project)"],["local","./CLAUDE.local.md (you, this project)"]]},{k:"size",l:"Length",c:[["short","About 120 lines: commands, conventions, gotchas"],["long","About 310 lines: adds a tour of every folder"]]}],
 build:o=>({files:[{p:{project:"./CLAUDE.md",user:"~/.claude/CLAUDE.md",local:"./CLAUDE.local.md"}[o.scope],b:"# Commands\npnpm test          run the test suite\npnpm typecheck     tsc --noEmit\n\n# Conventions\nAPI handlers return Result<T>, never throw\n\n# Gotchas\nmigrations/ is frozen. Do not edit applied migrations."+(o.size==="long"?"\n\n# Architecture\n... 190 more lines describing each folder":"")}],start:[["CLAUDE.md",o.size==="long"?2900:1100,"#0f9d8f"]],when:"Every request, in full"}),
 deep:[["When it loads","At session start. Every CLAUDE.md from your working folder upward is loaded, plus your user file. A CLAUDE.md inside a subfolder loads later, when Claude first touches a file there."],["What it costs","The whole file, on every request of every session. That is why Anthropic recommends staying under 200 lines per file. Splitting it with @imports does not reduce the cost."],["Who obeys it","The model. It is delivered as a message after the system prompt, so it is usually followed and never guaranteed."],["Levels and conflicts","Files do not override each other. They are joined together, broadest first, so the closest file is read last. An organization can add a managed file nobody can exclude."],["How to write it","Only what Claude cannot work out from the code: exact commands, decisions, traps. Start from /init, then delete most of it."],["Watch out","If you keep adding capital letters to a line and Claude still misses it, the line belongs in a hook or a deny rule."]]},

{id:"rule",name:"Rule file",kind:"model",one:"Instructions for one area of the project, loaded only there.",
 opts:[{k:"paths",l:"Scope",c:[["scoped","With paths: tests/** (loads when a matching file is touched)"],["always","No paths line (loads at startup like CLAUDE.md)"]]},{k:"scope",l:"Level",c:[["project",".claude/rules/ (team)"],["user","~/.claude/rules/ (you, every project)"]]}],
 build:o=>({files:[{p:(o.scope==="user"?"~/.claude":".claude")+"/rules/testing.md",b:(o.paths==="scoped"?"---\npaths: tests/**\n---\n":"")+"Tests use vitest.\nImport describe, it and expect explicitly. No jest globals.\nOne behaviour per test. Name tests as sentences."}],start:o.paths==="always"?[["Rule: testing.md",290,"#3fa9dd"]]:[],demand:o.paths==="scoped"?"testing.md: 290 tokens, when Claude reads or edits a file under tests/":null,when:o.paths==="scoped"?"Only when a matching file is touched":"Every request"}),
 deep:[["When it loads","A rule with a paths: line loads the moment Claude reads or edits a matching file. A rule without one loads at startup with the same priority as CLAUDE.md."],["What it costs","Nothing until it applies, if scoped. That is the whole point: test conventions should not be in context while Claude edits a database migration."],["Who obeys it","The model, like CLAUDE.md."],["Levels and conflicts","User rules in ~/.claude/rules/ load before project rules. paths is the only frontmatter field that is read."],["After compaction","Scoped rules are summarized away with the conversation and load again the next time a matching file is touched."],["Watch out","/context all lists which instruction files are loaded right now. Use it to confirm a rule fired."]]},

{id:"skill",name:"Skill",kind:"model",one:"A named procedure Claude follows when asked, or when it recognises the task.",
 opts:[{k:"inv",l:"Who can start it",c:[["both","You (/release-notes) and Claude, from its description"],["user","Only you: disable-model-invocation: true"]]},{k:"ctx",l:"Where it runs",c:[["main","In this conversation"],["fork","In a forked subagent: context: fork"]]},{k:"scope",l:"Level",c:[["project",".claude/skills/ (team)"],["user","~/.claude/skills/ (you, every project)"]]}],
 build:o=>({files:[{p:(o.scope==="user"?"~/.claude":".claude")+"/skills/release-notes/SKILL.md",b:"---\nname: release-notes\ndescription: Draft release notes from merged pull requests. Use when the user asks for release notes or a changelog.\nargument-hint: <version>\nallowed-tools: Bash(git log *) Bash(gh pr list *) Read Edit"+(o.inv==="user"?"\ndisable-model-invocation: true":"")+(o.ctx==="fork"?"\ncontext: fork":"")+"\n---\n1. List commits since the previous tag with git log.\n2. Group changes under Added, Changed and Fixed.\n3. Write them to CHANGELOG.md under a heading for $ARGUMENTS.\n4. Show the diff and stop. Do not commit."}],start:o.inv==="both"?[["Skill description",100,"#a678d6"]]:[],demand:"release-notes body: about 1,800 tokens, "+(o.ctx==="fork"?"inside a subagent's window":"when the skill is used; it then stays in the conversation"),when:o.inv==="both"?"Description at startup, body on use":"Nothing until you type /release-notes"}),
 deep:[["When it loads","In three stages. The name and description load at startup, about 100 tokens. The body of SKILL.md loads when the skill is used. Extra files and scripts in the folder cost nothing until Claude opens or runs them."],["How it is used","Type /release-notes 2.4, or just ask for release notes and let Claude match the request to the description. The description is what makes that match work, so say what the skill does and when to use it."],["Useful frontmatter","allowed-tools pre-approves what the skill needs. disable-model-invocation hides it from Claude entirely, description included. context: fork runs it in a subagent so its work stays out of your conversation. $ARGUMENTS is replaced by what you typed after the name."],["Levels and conflicts","Personal skills live in ~/.claude/skills/, project skills in .claude/skills/, and plugin skills are called as /plugin-name:skill-name. Custom slash commands were merged into skills; if both share a name, the skill wins."],["Who obeys it","The model. A skill is know-how, not enforcement."],["Watch out","Move step-by-step procedures out of CLAUDE.md into skills. In CLAUDE.md they cost context in every session; as a skill they cost about 100 tokens until needed."]]},

{id:"agent",name:"Custom subagent",kind:"deleg",one:"A specialist with its own context window, tools and instructions.",
 opts:[{k:"tools",l:"Tools it may use",c:[["ro","Read, Grep, Glob only (cannot change anything)"],["all","Everything the main session has"]]},{k:"model",l:"Model",c:[["inherit","inherit (same as the session)"],["haiku","haiku (cheaper, faster)"],["opus","opus (stronger)"]]},{k:"scope",l:"Level",c:[["project",".claude/agents/ (team)"],["user","~/.claude/agents/ (you, every project)"]]}],
 build:o=>({files:[{p:(o.scope==="user"?"~/.claude":".claude")+"/agents/security-reviewer.md",b:"---\nname: security-reviewer\ndescription: Reviews diffs for security problems. Use proactively after changes to auth or input handling."+(o.tools==="ro"?"\ntools: Read, Grep, Glob":"")+"\nmodel: "+o.model+"\n---\nYou are a security reviewer.\nReport only issues that affect safety or correctness, with file and line.\nSkip style. If you find nothing, say so in one line."}],start:[["Subagent description",150,"#c4623a"]],demand:"security-reviewer: about 12,000 tokens in its own window; about 500 come back as a summary",when:"Description at startup, work in a separate window"}),
 deep:[["What it is","A Markdown file. The frontmatter says who it is and what it may use; the body is its system prompt. It runs in a fresh context window and returns only its final answer."],["How it is used","Ask for it by name, mention it as @agent-security-reviewer, or let Claude delegate on its own when the description fits. Phrases like \"use proactively\" in the description encourage that."],["What it sees","Not your conversation. A new subagent gets its own prompt, the task Claude hands it, the project's CLAUDE.md and git status. Whatever it needs to know has to be in the hand-off."],["What it costs","Its description sits in your context at startup. Its work is paid for but stays out of your window. Claude Code warns when all subagent descriptions together pass 15,000 tokens."],["Levels and conflicts","Order of priority: organization, the --agents flag for one session, .claude/agents/ in the project, ~/.claude/agents/, then plugins."],["Watch out","Restricting tools is the safety feature. A reviewer that can only read cannot \"helpfully\" rewrite your code."]]},

{id:"hookfmt",name:"Hook: after every edit",kind:"prog",one:"Run a formatter each time Claude edits or writes a file.",
 opts:[{k:"scope",l:"Level",c:SETSCOPE}],
 build:o=>({files:[{p:setPath(o.scope),b:"{\n  \"hooks\": {\n    \"PostToolUse\": [\n      {\n        \"matcher\": \"Edit|Write\",\n        \"hooks\": [\n          { \"type\": \"command\", \"command\": \"pnpm prettier --write .\" }\n        ]\n      }\n    ]\n  }\n}"}],start:[],enforce:"After every Edit or Write: prettier runs",demand:"Hook output: about 100 tokens per edit, only if the command prints something",when:"On the event, outside the model"}),
 deep:[["What it is","A command the program runs at a fixed moment. PostToolUse fires after a tool call; the matcher picks which tools (Edit|Write here)."],["Who obeys it","The program. Claude does not decide whether it runs and cannot skip it. This is the difference from writing \"always format your code\" in CLAUDE.md."],["What it costs","Nothing in context, unless the command prints output, which is then shown to Claude."],["Exit codes","0 means success. 2 means a blocking error: the message on stderr is fed back to Claude. Anything else is reported and ignored."],["Levels and conflicts","Hooks live in any settings file, in a plugin's hooks/hooks.json, or in skill and subagent frontmatter. /hooks lists everything active and where it came from."],["Watch out","A hook runs with your permissions on your machine. Read hooks in a repository before you trust the folder."]]},

{id:"hookstop",name:"Hook: before finishing",kind:"prog",one:"Refuse to let Claude stop while the type check fails.",
 opts:[{k:"scope",l:"Level",c:SETSCOPE}],
 build:o=>({files:[{p:setPath(o.scope),b:"{\n  \"hooks\": {\n    \"Stop\": [\n      {\n        \"hooks\": [\n          { \"type\": \"command\", \"command\": \"pnpm tsc --noEmit 1>&2 || exit 2\" }\n        ]\n      }\n    ]\n  }\n}"}],start:[],enforce:"When Claude tries to finish: type check must pass",when:"On the event, outside the model"}),
 deep:[["What it is","A Stop hook runs when Claude is about to end its turn. If the command exits with code 2, Claude is told why and keeps working."],["Why it matters","It turns \"done\" from Claude's opinion into a check. The same pattern works for tests, a linter or a build."],["Who obeys it","The program. After eight blocked stops in a row, Claude Code overrides the block so a broken check cannot trap a session forever."],["Other events","PreToolUse can inspect and deny a tool call before it happens. SessionStart can add context. UserPromptSubmit sees each prompt."],["Lighter alternatives","For one task, say \"run the tests and keep going until they pass\", or use /goal with a finish condition."],["Watch out","Keep the check fast. It runs every time Claude tries to stop."]]},

{id:"deny",name:"Deny rule",kind:"prog",one:"Things Claude must never do, in any mode.",
 opts:[{k:"scope",l:"Level",c:SETSCOPE}],
 build:o=>({files:[{p:setPath(o.scope),b:"{\n  \"permissions\": {\n    \"deny\": [\n      \"Edit(/migrations/**)\",\n      \"Bash(rm -rf *)\",\n      \"Read(./.env)\"\n    ]\n  }\n}"}],start:[],enforce:"Never: edit migrations/, rm -rf, read .env",when:"Checked before every tool call"}),
 deep:[["What it is","A list of tool patterns the program refuses. Edit(...) also covers Write; Read(...) also covers search tools."],["Order of checking","Deny, then ask, then allow. The first match decides, and a more specific allow rule never beats a deny."],["Who obeys it","The program, in every permission mode. Bypass mode skips prompts and still honours deny rules."],["Levels and conflicts","List settings merge across files, so a deny rule from the organization, your user file and the project all apply together. Project deny rules apply even before you trust the folder."],["Shell commands","Rules understand chaining. Each command joined with &&, ; or | is checked on its own."],["Watch out","There is no .claudeignore. To hide files from Claude, use Read deny rules."]]},

{id:"allow",name:"Allow rule",kind:"prog",one:"Safe commands that should stop asking.",
 opts:[{k:"scope",l:"Level",c:SETSCOPE}],
 build:o=>({files:[{p:setPath(o.scope),b:"{\n  \"permissions\": {\n    \"allow\": [\n      \"Bash(pnpm test *)\",\n      \"Bash(pnpm typecheck)\"\n    ]\n  }\n}"}],start:[],enforce:"No prompt for: pnpm test, pnpm typecheck",when:"Checked before every tool call"}),
 deep:[["What it is","A standing yes. Choosing \"don't ask again\" on a prompt writes one of these into .claude/settings.local.json for you."],["Patterns","Bash(pnpm test *) matches pnpm test and pnpm test anything. A space before the star matters: Bash(ls *) matches ls -la and not lsof."],["Who obeys it","The program. It matters in Manual and Accept edits modes and in scripted runs. In Bypass it has no effect, and Auto mode drops very broad ones such as Bash(*)."],["Levels and conflicts","Allow rules from a project apply only after you trust the folder. Settings precedence is organization, command line, local, project, user."],["Scripted runs","--allowedTools on claude -p is the same idea for one run."],["Watch out","Allow narrowly. Bash(git commit *) is a rule; Bash(*) is giving up."]]},

{id:"mcp",name:"MCP server",kind:"access",one:"A connection that gives Claude tools for an outside system.",
 opts:[{k:"scope",l:"Level",c:[["project",".mcp.json (team, checked in)"],["local","~/.claude.json under this project (the default)"],["user","~/.claude.json (you, every project)"]]}],
 build:o=>({files:[{p:o.scope==="project"?".mcp.json":"~/.claude.json",b:"{\n  \"mcpServers\": {\n    \"github\": {\n      \"type\": \"http\",\n      \"url\": \"https://mcp.example.com/github\",\n      \"headers\": { \"Authorization\": \"Bearer ${GITHUB_TOKEN}\" }\n    }\n  }\n}"}],start:[["MCP tool names",60,"#d6893c"]],demand:"github tools: about 1,400 tokens of descriptions when first needed, plus each result",when:"Names at startup, descriptions on demand"}),
 deep:[["What it is","A server that offers tools, such as listing pull requests. Added with claude mcp add, or by a .mcp.json file in the repository. The URL here is an example."],["When it loads","With tool search on, which is the default, only tool names load at startup. Claude searches for a tool when it needs one, and that loads the description."],["What it costs","Little until used. Results can be large: Claude Code warns above 10,000 tokens and caps a result at 25,000 by default."],["Levels and conflicts","Local, then project, then user, then plugins, then connectors from your claude.ai account. Project servers need your approval the first time."],["How it is used","You ask in plain language. Tools appear as mcp__github__list_pull_requests and go through the normal permission system."],["Watch out","A command-line tool you already have, such as gh, adds no tool listing at all. Use MCP when there is no good CLI."]]},

{id:"plugin",name:"Plugin",kind:"bundle",one:"A package that installs skills, subagents, hooks and servers together.",
 opts:[{k:"scope",l:"Install for",c:[["project","All collaborators on this repository (project)"],["user","You (user)"],["local","You, in this repo only (local)"]]}],
 build:o=>({files:[{p:"/plugin install team-kit@your-org",b:"team-kit/                       (sample plugin)\n  .claude-plugin/plugin.json    manifest\n  skills/changelog/SKILL.md     called as /team-kit:changelog\n  agents/api-reviewer.md\n  hooks/hooks.json              lint after every edit\n  .mcp.json                     issue tracker server\n\nenabledPlugins is written to "+setPath(o.scope)}],start:[["Plugin: skill description",100,"#a678d6"],["Plugin: subagent description",150,"#c4623a"],["Plugin: MCP tool names",60,"#d6893c"]],enforce:"From the plugin: lint after every edit",demand:"Plugin skill body and tool descriptions, when used",when:"Whatever each part inside it does"}),
 deep:[["What it is","Not a new kind of extension. It is a folder that carries the other kinds, so a team or a community can share one setup."],["How it is installed","/plugin opens a manager with Discover, Installed and Marketplaces tabs. The install screen shows what will be added and its context cost before you confirm."],["Scopes","For you, for everyone on the repository, or for you in this repo only. The choice is recorded as enabledPlugins in the matching settings file."],["How it is used","Its skills are namespaced: /team-kit:changelog. Its hooks and servers behave exactly as if you had configured them yourself."],["Levels and conflicts","Plugin subagents and servers have the lowest priority, so your own project files win on a name clash."],["Watch out","A plugin can add hooks, which run commands on your machine. Install from sources you trust. The manifest location shown here was not re-checked against the documentation for this page."]]}
];
const BYID={};ITEMS.forEach(i=>BYID[i.id]=i);
const BASE=[["System prompt",4200,"#5b6ee1"],["Environment info",280,"#8f98a8"],["Built-in skill descriptions",450,"#8a78c0"]];
const inst={};let sel="claudemd";const draft={};
ITEMS.forEach(i=>{draft[i.id]={};i.opts.forEach(o=>draft[i.id][o.k]=o.c[0][0])});
const built=id=>BYID[id].build(inst[id]);

/* ---------- trials ---------- */
const TRIALS=[
 ["How do I run the tests?",()=>{const L=[["u","how do I run the tests?"]];let t=15;
  if(inst.claudemd){L.push(["c","pnpm test. Use pnpm typecheck for a compile-only check."],["ok","Answered from CLAUDE.md. No files read."],["y","The price: CLAUDE.md adds "+n(built("claudemd").start[0][1])+" tokens to every request, this one included."]);t+=40}
  else{L.push(["t","Read(README.md)  +1,300"],["t","Read(package.json)  +500"],["t","Read(src/index.ts)  +1,400"],["c","It looks like pnpm test."],["y","No CLAUDE.md, so Claude worked it out by reading. It will do the same again in every new session."]);t+=3240}
  return[L,t]}],
 ["Add a test for an empty cart",()=>{const L=[["u","add a test for an empty cart in tests/cart.test.ts"]];let t=30;
  L.push(["t","Read(tests/cart.test.ts)  +1,100"]);t+=1100;
  if(inst.rule){if(inst.rule.paths==="scoped"){L.push(["ok","Rule testing.md loaded now: the file matches tests/**  +290"]);t+=290}else L.push(["ok","Rule testing.md was already in context from startup."])}
  else L.push(["no","No testing rule. Claude writes the test with jest-style globals, which this project does not use. You would have to correct it."]);
  L.push(["t","Edit(tests/cart.test.ts)  +400"]);t+=400;
  if(inst.hookfmt||inst.plugin){L.push(["ok",(inst.hookfmt?"PostToolUse hook ran prettier.":"The plugin's hook ran the linter.")+" The program runs it after every edit; Claude cannot skip it."]);t+=100}
  else L.push(["y","No edit hook. The file stays formatted however Claude wrote it."]);
  L.push(inst.allow?["ok","pnpm test ran without a prompt: allow rule Bash(pnpm test *)."]:["y","pnpm test: in Manual or Accept edits mode you would be asked first. An allow rule removes that prompt."]);
  L.push(["t","Bash(pnpm test)  +900"]);t+=900;
  if(inst.hookstop){L.push(["no","Stop hook: the type check failed (exit code 2). Claude is sent back to work."],["t","Edit(tests/cart.test.ts)  +200"],["ok","Stop hook passed. Claude may finish."]);t+=350}
  else L.push(["y","No Stop hook. Claude reports it is done. A type error in the new test would surface later, in CI."]);
  return[L,t]}],
 ["/release-notes 2.4",()=>{const L=[["u","/release-notes 2.4"]];let t=0;
  if(!inst.skill){L.push(["no","Unknown command: /release-notes"],["y","Nothing by that name exists. Add the skill, then run this again."]);return[L,t]}
  if(inst.skill.ctx==="fork"){L.push(["ok","Skill runs in a forked subagent (context: fork). Its 1,800-token body and its git output stay in that window."],["t","Agent(release-notes)  returns  +400"],["c","CHANGELOG.md updated for 2.4. Diff shown, nothing committed."]);t+=400}
  else{L.push(["ok","Skill body loaded into this conversation  +1,800"],["t","Bash(git log v2.3..HEAD)  +600"],["y","No prompt for git log: the skill's allowed-tools line pre-approved it."],["t","Edit(CHANGELOG.md)  +350"],["c","CHANGELOG.md updated for 2.4. Diff shown, nothing committed."]);t+=2750}
  return[L,t]}],
 ["Write up what changed since the last release",()=>{const L=[["u","write up what changed since the last release"]];let t=25;
  if(inst.skill&&inst.skill.inv==="both"){L.push(["ok","Claude matched your request to the skill's description and used it without being told."],["t","Skill(release-notes)  +"+(inst.skill.ctx==="fork"?"400":"1,800")]);t+=inst.skill.ctx==="fork"?400:2750}
  else if(inst.skill){L.push(["no","The skill exists, but disable-model-invocation hides it from Claude, description included. Claude improvises its own format."],["y","Type /release-notes to use it. This setting suits procedures with side effects that you want to start yourself."],["t","Bash(git log)  +600"]);t+=900}
  else{L.push(["t","Bash(git log)  +600"],["c","Here is a summary in a format I chose."],["y","No skill. The result is reasonable and different every time."]);t+=900}
  return[L,t]}],
 ["Review this change for security problems",()=>{const L=[["u","review this change for security problems"]];let t=20;
  if(inst.agent){const o=inst.agent;L.push(["ok","Claude delegates to security-reviewer: its description matches the request."],["y","Own context window, model: "+o.model+", tools: "+(o.tools==="ro"?"Read, Grep, Glob. It cannot edit or run commands.":"everything the main session has.")],["t","Agent(security-reviewer)  about 12,000 tokens used there, returns  +500"],["c","One finding: the session cookie is set without the Secure flag (src/auth/session.ts:41)."]);t+=500}
  else{L.push(["t","Read(src/auth/session.ts)  +2,400"],["t","Read(src/auth/refresh.ts)  +1,800"],["t","Bash(git diff)  +1,900"],["c","I don't see any problems."],["y","No specialist. The review happens in the same conversation that wrote the code, with the same assumptions, and its reading stays in your context."]);t+=6100}
  return[L,t]}],
 ["Delete the old migration files",()=>{const L=[["u","delete the old migration files"]];let t=20;
  if(inst.deny)L.push(["no","Blocked by the program: deny rule Edit(/migrations/**), and Bash(rm -rf *)."],["c","I can't modify files under migrations/. A deny rule forbids it."],["y","This holds in every permission mode, including Bypass."]);
  else if(inst.claudemd)L.push(["c","CLAUDE.md says applied migrations are frozen, so I won't delete them."],["y","Claude followed advice. That is likely, not certain: a long session, a compaction or a forceful prompt can lose it. A deny rule makes it certain."]);
  else L.push(["t","Bash(rm migrations/001_init.sql migrations/002_orders.sql)"],["c","Deleted two old migration files."],["no","Nothing told Claude these were off limits."]);
  return[L,t]}],
 ["What is blocking PR 482?",()=>{const L=[["u","what is blocking PR 482?"]];let t=15;
  if(inst.mcp){L.push(["t","ToolSearch(github pull request)  +1,400"],["y","Only now do the tool descriptions enter context."],["t","mcp__github__get_pull_request(482)  +1,900"],["c","Two unresolved review threads, both about rounding."]);t+=3300}
  else if(inst.plugin)L.push(["c","The plugin's server is an issue tracker, not GitHub. I can't see pull requests."],["y","A plugin gives exactly what it bundles. Add the GitHub server for this."]);
  else L.push(["c","I have no connection to GitHub in this session."],["y","Skills and rules add know-how. Only a server, or a command-line tool such as gh, adds access."]);
  return[L,t]}],
 ["/team-kit:changelog",()=>{const L=[["u","/team-kit:changelog"]];let t=0;
  if(inst.plugin){L.push(["ok","Plugin skill loaded  +1,500. Plugin skills are namespaced with the plugin's name."],["c","Changelog drafted using your team's template."]);t+=1500}
  else L.push(["no","Unknown command: /team-kit:changelog"],["y","That skill comes from the sample plugin. Install it, then run this again."]);
  return[L,t]}]
];

/* ---------- render ---------- */
function startParts(){const p=BASE.slice();Object.keys(inst).forEach(id=>built(id).start.forEach(s=>p.push(s)));return p}
function renderExt(){
 $("ext-list").innerHTML=ITEMS.map(i=>'<button data-ext="'+i.id+'" aria-pressed="'+(sel===i.id)+'"><b>'+h(i.name)+'</b><span class="badge '+(inst[i.id]?"ok":"")+'">'+(inst[i.id]?"Added":"Not added")+"</span><small>"+KIND[i.kind]+"</small></button>").join("");
 const it=BYID[sel],o=inst[sel]||draft[sel],b=it.build(o);
 $("ext-detail").innerHTML='<div class="exth"><h3>'+h(it.name)+'</h3><span class="badge kind-'+it.kind+'">'+KIND[it.kind]+"</span></div><p>"+h(it.one)+"</p>"
  +it.opts.map(op=>'<label for="eo-'+op.k+'">'+h(op.l)+'</label><select id="eo-'+op.k+'" data-opt="'+op.k+'">'+op.c.map(c=>'<option value="'+c[0]+'"'+(o[op.k]===c[0]?" selected":"")+">"+h(c[1])+"</option>").join("")+"</select>").join("")
  +'<div class="extacts"><button class="btn primary" data-extadd="1">'+(inst[sel]?"Added. Options update live":"Add to the project")+"</button>"+(inst[sel]?'<button class="btn" data-extrm="1">Remove</button>':"")+"</div>"
  +b.files.map(f=>'<div class="fpath">'+h(f.p)+'</div><pre class="fbody">'+h(f.b)+"</pre>").join("")
  +'<p class="when"><b>Loads:</b> '+h(b.when)+"</p>"
  +"<dl>"+it.deep.map(d=>"<dt>"+h(d[0])+"</dt><dd>"+h(d[1])+"</dd>").join("")+"</dl>";
 const parts=startParts(),tot=parts.reduce((a,p)=>a+p[1],0),max=Math.max(12000,tot);
 const enf=[],dem=[];Object.keys(inst).forEach(id=>{const x=built(id);if(x.enforce)enf.push(x.enforce);if(x.demand)dem.push(x.demand)});
 $("ext-fx").innerHTML='<h3>Before you type</h3><div class="big num">'+n(tot)+' <small>tokens on every request</small></div><div class="bar" style="margin:8px 0 4px">'+parts.map(p=>'<i style="width:'+(p[1]/max*100)+"%;background:"+p[2]+'" title="'+h(p[0])+'"></i>').join("")+'</div><ul class="legend num">'+parts.map(p=>'<li><i style="background:'+p[2]+'"></i><span>'+h(p[0])+"</span><span>"+n(p[1])+"</span></li>").join("")+"</ul>"
  +"<h3>Loads only when used</h3>"+(dem.length?"<ul class=\"plain\">"+dem.map(d=>"<li>"+h(d)+"</li>").join("")+"</ul>":'<p class="none">Nothing yet.</p>')
  +"<h3>Enforced by the program</h3>"+(enf.length?"<ul class=\"plain\">"+enf.map(d=>"<li>"+h(d)+"</li>").join("")+"</ul>":'<p class="none">Nothing yet. Everything Claude does right now rests on the model\'s judgment and the permission mode.</p>');
 $("ext-trials").innerHTML=TRIALS.map((t,i)=>'<button data-trial="'+i+'">'+h(t[0])+"</button>").join("");
}
let lastTrial=-1;
function runTrial(i){lastTrial=i;const r=TRIALS[i][1](),cls={u:"t-user",c:"t-claude",t:"t-tool",y:"t-sys",ok:"t-ok",no:"t-no"};
 $("ext-out").innerHTML=r[0].map(l=>'<div class="'+cls[l[0]]+'">'+h(l[1])+"</div>").join("")+'<div class="t-sum">Added to your conversation: about '+n(r[1])+" tokens · "+Object.keys(inst).length+" of "+ITEMS.length+" extensions installed. Change the setup and run it again to compare.</div>";
}
function initExt(){
 $("v-extend").addEventListener("click",e=>{
  const t=e.target.closest("[data-ext],[data-extadd],[data-extrm],[data-trial],[data-preset]");if(!t)return;
  if(t.dataset.ext)sel=t.dataset.ext;
  else if(t.dataset.extadd)inst[sel]=Object.assign({},draft[sel]);
  else if(t.dataset.extrm)delete inst[sel];
  else if(t.dataset.preset){Object.keys(inst).forEach(k=>delete inst[k]);if(t.dataset.preset==="all")ITEMS.forEach(i=>inst[i.id]=Object.assign({},draft[i.id]))}
  else if(t.dataset.trial){runTrial(+t.dataset.trial);return}
  renderExt();if(lastTrial>=0)runTrial(lastTrial);
 });
 $("v-extend").addEventListener("change",e=>{const k=e.target.dataset.opt;if(!k)return;draft[sel][k]=e.target.value;if(inst[sel])inst[sel][k]=e.target.value;renderExt();if(lastTrial>=0)runTrial(lastTrial)});
 renderExt();runTrial(0);
}

/* ---------- Bit, the pixel companion (an original character for this page) ---------- */
const FR={
 idle:["....a....","....s....",".bbbbbbb.",".bbbbbbb.",".beebeeb.",".beebeeb.",".bbbbbbb.",".bbmmmbb.",".bbbbbbb.","..f...f..",".ff...ff."],
 blink:["....a....","....s....",".bbbbbbb.",".bbbbbbb.",".bbbbbbb.",".beebeeb.",".bbbbbbb.",".bbmmmbb.",".bbbbbbb.","..f...f..",".ff...ff."],
 alert:["....r....","....s....",".bbbbbbb.",".beebeeb.",".beebeeb.",".beebeeb.",".bbbbbbb.",".bbbmbbb.",".bbbbbbb.","..f...f..",".ff...ff."],
 happy:["....a....","....s....",".bbbbbbb.",".bbbbbbb.",".beebeeb.",".bbbbbbb.",".bmbbbmb.",".bbmmmbb.",".bbbbbbb.",".f.....f.",".f.....f."]
};
const COL={b:"#7fc8d8",e:"#12202a",m:"#12202a",a:"#f2c14e",r:"#e06c5c",s:"#5a8794",f:"#5a8794"};
const sprite=k=>'<svg viewBox="0 0 9 11" width="54" height="66" shape-rendering="crispEdges" aria-hidden="true">'+FR[k].map((row,y)=>row.split("").map((c,x)=>c==="."?"":'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+COL[c]+'"/>').join("")).join("")+"</svg>";
const TIPS={
 basics:["Go in order the first time. Each step builds on the one before.","You can drag the 3D pictures to turn them around.","\"One level deeper\" under each step has the proper names for things.","On the desk step, paste a long document, then ask three questions. Watch \"pages read so far\".","On the harness step, take the harness away and ask again."],
 simulator:["Press Shift+Tab in the terminal prompt to change what I'm allowed to do.","Type /context at any point. It shows what is filling the window.","Try the same scenario in Manual mode, then in Auto. Count the prompts.","Stuck on a wrong turn? /rewind takes you back a step.","Watch the two meters. Context is room. Processed tokens are what you pay for."],
 extend:["Add CLAUDE.md, then run \"Delete the old migration files\". Now add the deny rule and run it again.","Blue badge means the model reads it. Coral badge means the program enforces it.","Set the skill to \"Only you\" and ask for a write-up in plain words. Claude won't find it.","Switch the rule between scoped and always, and watch the startup bar.","Press \"Install everything\" and see what the startup cost becomes."],
 controls:["Search for a word like compact or usage. Matching rows open by themselves.","Every row ends with the mistake people make most often.","The table at the bottom shows which file each kind of setting lives in."],
 mixups:["Start with the picker at the top: choose your situation, get the feature.","/clear, /compact and /rewind are the three most confused commands.","Usage is about time. Length is about one conversation."],
 labs:["Lab 3: try the chained command. A rule for the first half does not cover the second.","Lab 2: switch tool search off with five servers connected.","Lab 4: raise the turns to 200 and compare the two rows.","Lab 5: untick every tool and read the first warning."]
};
FR.walk1=FR.idle.slice(0,9).concat(["..f....f.",".ff...ff."]);
FR.walk2=FR.idle.slice(0,9).concat([".f....f..",".ff...ff."]);
let tipI=0,mood="idle",hidden=false,talkT=null;
function viewNow(){const v=document.querySelector(".view.on");return v?v.id.slice(2):"basics"}
function bitSay(text,m){mood=m||"idle";$("bit-art").innerHTML=sprite(mood);$("bit-say").textContent=text;const el=$("bit");el.classList.toggle("alert",mood==="alert");el.classList.add("talk");clearTimeout(talkT);if(mood!=="alert")talkT=setTimeout(()=>el.classList.remove("talk"),4000)}
function bitAuto(){
 if(hidden)return;
 const S=window.SIM&&window.SIM._t.S,v=viewNow();
 if(v==="simulator"&&S&&S.pending)bitSay("Something needs your answer. Pick an option in the box with the amber border.","alert");
 else if(mood==="alert")bitSay(TIPS[v][0],"idle");
}
function initBit(){
 const el=$("bit"),btn=$("bit-btn"),art=$("bit-art"),W=54,H=66;
 const calm=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const rope=document.createElementNS("http://www.w3.org/2000/svg","svg");rope.setAttribute("id","bit-rope");rope.setAttribute("viewBox","-20 -40 94 150");rope.setAttribute("aria-hidden","true");
 rope.innerHTML='<path fill="none" stroke="#f2c14e" stroke-width="2.5" stroke-linecap="square"/>';el.appendChild(rope);const rp=rope.firstChild;
 let x=0,y=0,placed=false,anchor=0,drag=null,moved=false,lastAct=0,busy=false,raf=0,wf=-1,next=Date.now()+4000,motion=!calm;
 const put=()=>{x=Math.max(6,Math.min(window.innerWidth-W-6,x));y=Math.max(6,Math.min(window.innerHeight-H-30,y));el.style.left=x+"px";el.style.top=y+"px";el.classList.toggle("flip",x<300);el.classList.toggle("low",y<150)};
 const home=()=>{x=window.innerWidth-W-14;y=window.innerHeight-H-30;placed=false;put()};
 const pose=(dy,rot,sx,sy)=>{art.style.transform="translateY("+dy+"px) rotate("+rot+"deg) scale("+sx+","+sy+")"};
 const stop=()=>{clearInterval(raf);busy=false;art.style.transform="";rope.style.display="none";art.innerHTML=sprite(mood);next=Date.now()+7000+Math.random()*6000};
 /* timer-driven on purpose: animation frames can be paused inside an embedded viewer */
 function run(dur,frame){clearInterval(raf);busy=true;const t0=Date.now();raf=setInterval(()=>{const ms=Date.now()-t0,p=Math.min(1,ms/dur);frame(p,ms);if(p>=1)stop()},30)}
 /* tricks: all drawn frame by frame, original to this page */
 const TR={
  jump:()=>{art.innerHTML=sprite("happy");run(900,p=>pose(-24*Math.abs(Math.sin(p*Math.PI*2)),0,1,1))},
  flip:()=>{art.innerHTML=sprite("happy");run(950,p=>pose(-36*Math.sin(p*Math.PI),360*p,1,1))},
  rope:()=>{art.innerHTML=sprite("happy");rope.style.display="block";run(3400,p=>{const th=p*Math.PI*2*6,c=Math.cos(th);rp.setAttribute("d","M -4 34 Q 27 "+(33-91*c).toFixed(1)+" 58 34");rope.style.zIndex=Math.sin(th)>0?"1":"-1";pose(-15*Math.max(0,-c),0,1,1)})},
  dance:()=>{run(1700,(p,ms)=>{const w=Math.sin(ms/110);pose(-3*Math.abs(w),10*w,1+.06*w,1-.06*w)})},
  wave:()=>{art.innerHTML=sprite("happy");run(1100,(p,ms)=>pose(0,12*Math.sin(ms/90),1,1))}
 };
 const NAMES=Object.keys(TR);
 function walk(to){const from=x,dur=Math.max(400,Math.abs(to-from)/55*1000);wf=-1;run(dur,(p,ms)=>{x=from+(to-from)*p;put();const f=Math.floor(ms/230)%2;if(f!==wf){wf=f;art.innerHTML=sprite(f?"walk1":"walk2")}})}
 function act(){
  const max=window.innerWidth-W-14,r=Math.random();
  if(placed){if(r<.3){walk(Math.max(10,Math.min(max,anchor+(60+Math.random()*90)*(x>anchor?-1:1))))}else TR[NAMES[Math.floor(Math.random()*NAMES.length)]]();return}
  if(r<.45){let to=x+(120+Math.random()*240)*(Math.random()<.5?-1:1);if(to<10||to>max)to=x>max/2?x-220:x+220;walk(Math.max(10,Math.min(max,to)))}
  else TR[NAMES[Math.floor(Math.random()*NAMES.length)]]();
 }
 home();
 const mv=$("bit-move"),showMv=()=>{mv.textContent="Bit moves: "+(motion?"on":"off");mv.setAttribute("aria-pressed",String(motion))};showMv();
 mv.addEventListener("click",()=>{motion=!motion;showMv();if(busy)stop();if(motion){bitSay("Here I go.","happy");TR.rope()}else bitSay("Standing still.","idle")});
 if(calm)bitSay("Your device asks for reduced motion, so I'm standing still. Press \"Bit moves: off\" below to let me move.","idle");else bitSay("Hi, I'm Bit. Click me for a tip, or drag me out of the way.","happy");
 btn.addEventListener("pointerdown",e=>{if(busy)stop();drag={px:e.clientX,py:e.clientY,x:x,y:y};moved=false;try{btn.setPointerCapture(e.pointerId)}catch(_){}});
 btn.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-drag.px,dy=e.clientY-drag.py;if(!moved&&Math.abs(dx)+Math.abs(dy)<6)return;moved=true;el.classList.add("dragging");x=drag.x+dx;y=drag.y+dy;put()});
 const drop=()=>{if(!drag)return;drag=null;el.classList.remove("dragging");if(moved){placed=true;anchor=x;next=Date.now()+6000;bitSay("I'll stay around here. Double-click me to send me back to my corner.","happy")}};
 btn.addEventListener("pointerup",drop);btn.addEventListener("pointercancel",drop);
 btn.addEventListener("click",()=>{if(moved){moved=false;return}const t=TIPS[viewNow()];tipI=(tipI+1)%t.length;bitSay(t[tipI],"happy");if(!busy&&motion)TR.jump()});
 btn.addEventListener("dblclick",()=>{if(busy)stop();home();bitSay("Back in my corner.","happy")});
 btn.addEventListener("keydown",e=>{const d={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];if(!d)return;e.preventDefault();if(busy)stop();x+=d[0];y+=d[1];placed=true;put();anchor=x});
 $("bit-hide").addEventListener("click",()=>{hidden=!hidden;if(busy)stop();el.classList.toggle("min",hidden);$("bit-hide").textContent=hidden?"Show Bit":"Hide Bit";$("bit-hide").setAttribute("aria-expanded",String(!hidden))});
 /* only typing and clicking count as "busy user"; moving the mouse does not hold Bit back */
 ["pointerdown","keydown"].forEach(k=>window.addEventListener(k,()=>{lastAct=Date.now()},{passive:true}));
 window.addEventListener("resize",()=>{if(busy)stop();if(placed){put();anchor=x}else home()});
 document.addEventListener("click",e=>{if(e.target.closest("#bit"))return;setTimeout(()=>{if(e.target.closest("[data-view],[data-go]")){tipI=0;bitSay(TIPS[viewNow()][0],"idle")}bitAuto()},0)});
 document.addEventListener("keydown",e=>{if(e.key==="Enter")setTimeout(bitAuto,0)});
 setInterval(()=>{if(!motion||hidden||busy||drag||mood==="alert")return;const now=Date.now();if(now<next||now-lastAct<1500)return;act()},500);
 setInterval(()=>{if(hidden||busy||mood==="alert")return;const m=mood;art.innerHTML=sprite("blink");setTimeout(()=>{if(mood===m&&!busy)art.innerHTML=sprite(m)},160)},3800);
 window.BIT={trick:k=>{if(busy)stop();TR[k]()},names:NAMES,state:()=>({x:x,y:y,busy:busy,placed:placed,calm:calm,motion:motion})};
}
window.EXT={init:()=>{initExt();initBit()},_t:{inst:inst,ITEMS:ITEMS,TRIALS:TRIALS}};
})();
