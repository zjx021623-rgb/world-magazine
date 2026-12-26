import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const tasks=JSON.parse(readFileSync(new URL('./tasks.json',import.meta.url),'utf8'));
const roles=['Codex','Gemini','ChatGPT','Antigravity','Dot'];
const role=process.argv[2];
assert(!role || roles.includes(role),'Unknown role');
const byId=new Map(tasks.map(t=>[t.id,t]));
assert(tasks.length && byId.size===tasks.length,'Empty or duplicate tasks');
const seen=new Set(),active=new Set();
function check(t){
  assert(t,'Missing dependency');
  if(seen.has(t.id)) return;
  assert(!active.has(t.id),'Circular dependency');
  active.add(t.id);
  assert(/^[A-Z][0-9]+$/.test(t.id) && roles.includes(t.owner) && t.title.trim() && t.accept.trim());
  assert(['todo','doing','blocked','review','done'].includes(t.state));
  if(t.state!=='todo') assert(t.note.trim(),'Missing handoff '+t.id);
  if(t.state==='done') assert(t.evidence.trim(),'Missing evidence '+t.id);
  for(const id of t.needs) check(byId.get(id));
  active.delete(t.id);
  seen.add(t.id);
}
tasks.forEach(check);
for(const t of tasks){
  const wait=t.needs.filter(id=>byId.get(id).state!=='done');
  if(wait.length) assert(['todo','blocked'].includes(t.state),'Unfinished dependencies '+t.id);
  if(role && t.owner!==role) continue;
  const status=t.state!=='todo'?t.state:wait.length?'等待 '+wait.join(','):'可接手';
  console.log([t.id,t.owner,status,t.title,t.accept,t.note,t.evidence].filter(Boolean).join(' | '));
}
