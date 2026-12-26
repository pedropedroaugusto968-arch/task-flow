import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=dirname(fileURLToPath(import.meta.url));
const allowed=['todo','doing','done'];
const priorities=['low','medium','high'];
export function createApp(path=join(base,'data/tasks.sqlite')){
 if(path!==':memory:') mkdirSync(dirname(path),{recursive:true});
 const db=new DatabaseSync(path);
 db.exec(`CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',project_id INTEGER REFERENCES projects(id),status TEXT NOT NULL DEFAULT 'todo',priority TEXT NOT NULL DEFAULT 'medium',due TEXT,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 INSERT OR IGNORE INTO projects(id,name) VALUES (1,'Meu projeto'),(2,'Estudos');`);
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
 async function body(req){let s='';for await(const c of req){s+=c;if(s.length>50000)throw Error('Dados muito grandes');}return JSON.parse(s||'{}');}
 function values(p){let title=String(p.title??'').trim(),description=String(p.description??'').trim(),status=p.status??'todo',priority=p.priority??'medium',project=Number(p.project_id),due=p.due||null;
 if(!title||title.length>150||description.length>1000||!allowed.includes(status)||!priorities.includes(priority)||!db.prepare('SELECT id FROM projects WHERE id=?').get(project)|| (due&&(!/^\d{4}-\d{2}-\d{2}$/.test(due)||isNaN(Date.parse(due)))))throw Error('Preencha os dados corretamente.');return [title,description,project,status,priority,due];}
 const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 try{
 if(req.method==='GET' && url.pathname==='/api/projects')return json(res,200,db.prepare('SELECT * FROM projects ORDER BY name').all());
 if(req.method==='POST' && url.pathname==='/api/projects'){let name=String((await body(req)).name??'').trim();if(!name||name.length>80)throw Error('Nome inválido');let r=db.prepare('INSERT INTO projects(name) VALUES(?)').run(name);return json(res,201,{id:Number(r.lastInsertRowid),name});}
 if(req.method==='GET' && url.pathname==='/api/tasks')return json(res,200,db.prepare('SELECT tasks.*,projects.name project FROM tasks JOIN projects ON projects.id=tasks.project_id ORDER BY tasks.id DESC').all());
 if(req.method==='POST' && url.pathname==='/api/tasks'){let r=db.prepare('INSERT INTO tasks(title,description,project_id,status,priority,due) VALUES(?,?,?,?,?,?)').run(...values(await body(req)));return json(res,201,{id:Number(r.lastInsertRowid)});}
 let m=url.pathname.match(/^\/api\/tasks\/(\d+)$/);
 if(m&&['PUT','DELETE'].includes(req.method)){
 let id=Number(m[1]),existing=db.prepare('SELECT * FROM tasks WHERE id=?').get(id);if(!existing)return json(res,404,{error:'Tarefa não encontrada'});
 if(req.method==='DELETE')db.prepare('DELETE FROM tasks WHERE id=?').run(id);
 else db.prepare('UPDATE tasks SET title=?,description=?,project_id=?,status=?,priority=?,due=? WHERE id=?').run(...values({...existing,...await body(req)}),id);
 return json(res,200,{ok:true});}
 let files={'/':'index.html','/style.css':'style.css','/app.js':'app.js'};
 if(req.method==='GET'&&files[url.pathname]){let file=files[url.pathname];res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8'});return res.end(readFileSync(join(base,'public',file)));}
 return json(res,404,{error:'Rota inexistente'});
 }catch(e){return json(res,400,{error:e.message.includes('UNIQUE')?'Projeto já existe':e.message});}
 });server.on('close',()=>db.close());return server;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])createApp().listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('TaskFlow: http://localhost:'+ (process.env.PORT||3000)));
