import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import styles from './App.module.css';
const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
async function api(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(body !== undefined ? {'Content-Type':'application/json'} : {}), ...(token ? {Authorization:`Bearer ${token}`} : {}) }, ...(body !== undefined ? {body:JSON.stringify(body)} : {}) });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}
function ProductCard({ name, price, description }) {
  const [quantity, setQuantity] = useState(1);
  return <article className={styles.product}><span className={styles.kicker}>REACT PRACTICE · PROPS & STATE</span><h2>{name}</h2><p>{description}</p><strong>₹{price} per item</strong><div className={styles.actions}><button onClick={()=>setQuantity(q=>Math.max(1,q-1))} aria-label="Decrease quantity">−</button><span>{quantity}</span><button onClick={()=>setQuantity(q=>q+1)} aria-label="Increase quantity">+</button></div><p>Total: <b>₹{price*quantity}</b></p></article>;
}
function Home() {
  return <><section className={styles.hero}><span className={styles.kicker}>SKILL NEXIS · MERN WEEK 2</span><h1>Smart Task & Notes Manager</h1><p>Manage daily work, save notes, and learn React and REST APIs.</p></section><section className={styles.grid}><ProductCard name="Study Notebook" price={149} description="A sample product demonstrating reusable React components."/><ProductCard name="Desk Planner" price={249} description="Change quantity to see React state update instantly."/></section><section className={styles.panel}><h2>What this project demonstrates</h2><p>React components, props, state, CSS modules, React Router, Express REST APIs, MongoDB and JWT authentication.</p><p>Open Practice To-Do for the local React exercise, or register to use the database-backed tasks and notes.</p></section></>;
}
function PracticeTodo(){
  const [items,setItems]=useState([]), [title,setTitle]=useState('');
  return <section className={styles.panel}><h1>Practice To-Do</h1><p>React-only add/delete exercise. Items reset on refresh.</p><form className={styles.inline} onSubmit={e=>{e.preventDefault(); if(title.trim()){setItems(a=>[...a,{id:crypto.randomUUID(),title:title.trim()}]);setTitle('');}}}><input aria-label="Task" placeholder="Enter a task" value={title} onChange={e=>setTitle(e.target.value)} required/><button>Add</button></form>{items.length===0 && <p>No tasks yet.</p>}{items.map(item=><div className={styles.item} key={item.id}><span>{item.title}</span><button className={styles.danger} onClick={()=>setItems(a=>a.filter(x=>x.id!==item.id))}>Delete</button></div>)}</section>;
}
function AuthPage({ session, setSession }) {
  const [register,setRegister]=useState(false), [name,setName]=useState(''), [email,setEmail]=useState(''), [password,setPassword]=useState(''), [error,setError]=useState(''), [busy,setBusy]=useState(false);
  if(session) return <Navigate to="/tasks" replace/>;
  async function submit(e){e.preventDefault();setError('');setBusy(true);try{setSession(await api('/auth/'+(register?'register':'login'),{method:'POST',body:{name,email,password}}));}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <section className={styles.panel}><h1>{register?'Create account':'Login'}</h1><form className={styles.form} onSubmit={submit}>{register&&<label>Name<input value={name} onChange={e=>setName(e.target.value)} required maxLength={80}/></label>}<label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={register?'new-password':'current-password'}/></label>{error&&<p role="alert" className={styles.error}>{error}</p>}<button disabled={busy}>{busy?'Please wait…':register?'Register':'Login'}</button></form><button className={styles.secondary} onClick={()=>{setRegister(r=>!r);setError('');}}>{register?'Already have an account? Login':'New user? Register'}</button></section>;
}
function Manager({ token, kind }) {
  const notes=kind==='notes', path='/'+kind;
  const [items,setItems]=useState([]), [title,setTitle]=useState(''), [content,setContent]=useState(''), [editing,setEditing]=useState(null), [error,setError]=useState(''), [busy,setBusy]=useState(false), [loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;api(path,{token}).then(data=>{if(active)setItems(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[path,token]);
  function reset(){setEditing(null);setTitle('');setContent('');}
  async function action(fn){setBusy(true);setError('');try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
  function submit(e){e.preventDefault();action(async()=>{const item=await api(path+(editing?'/'+editing:''),{token,method:editing?'PUT':'POST',body:{title,...(notes?{content}:{})}});setItems(a=>editing?a.map(x=>x._id===editing?item:x):[item,...a]);reset();});}
  function remove(id){action(async()=>{await api(path+'/'+id,{token,method:'DELETE'});setItems(a=>a.filter(x=>x._id!==id));if(editing===id)reset();});}
  function toggle(item){action(async()=>{const updated=await api(path+'/'+item._id,{token,method:'PUT',body:{completed:!item.completed}});setItems(a=>a.map(x=>x._id===item._id?updated:x));});}
  return <section className={styles.panel}><h1>{notes?'My Notes':'My Tasks'}</h1><p>Private records saved in MongoDB.</p><form className={styles.form} onSubmit={submit}><label>Title<input value={title} onChange={e=>setTitle(e.target.value)} required maxLength={150}/></label>{notes&&<label>Content<textarea rows={4} maxLength={5000} value={content} onChange={e=>setContent(e.target.value)}/></label>}<div className={styles.actions}><button disabled={busy||loading}>{editing?'Save changes':notes?'Add note':'Add task'}</button>{editing&&<button type="button" className={styles.secondary} onClick={reset}>Cancel</button>}</div></form>{error&&<p className={styles.error} role="alert">{error}</p>}{loading?<p>Loading…</p>:items.length===0?<p>No records yet.</p>:items.map(item=><article className={styles.item} key={item._id}><div>{!notes&&<label className={styles.check}><input type="checkbox" checked={item.completed} disabled={busy} onChange={()=>toggle(item)}/> Done</label>}<strong className={item.completed?styles.done:''}>{item.title}</strong>{notes&&<p className={styles.note}>{item.content}</p>}</div><div className={styles.actions}><button disabled={busy} className={styles.secondary} onClick={()=>{setEditing(item._id);setTitle(item.title);setContent(item.content||'');}}>Edit</button><button disabled={busy} className={styles.danger} onClick={()=>remove(item._id)}>Delete</button></div></article>)}</section>;
}
function App(){
  const [session,setSession]=useState(null);
  return <BrowserRouter><header className={styles.header}><strong>Task & Notes</strong><nav><NavLink to="/" end>Home</NavLink><NavLink to="/practice">Practice To-Do</NavLink><NavLink to="/tasks">Tasks</NavLink><NavLink to="/notes">Notes</NavLink>{session?<button onClick={()=>setSession(null)}>Logout</button>:<NavLink to="/login">Login</NavLink>}</nav></header><main className={styles.main}>{session&&<p className={styles.kicker}>Signed in as {session.user.name}</p>}<Routes><Route path="/" element={<Home/>}/><Route path="/practice" element={<PracticeTodo/>}/><Route path="/login" element={<AuthPage session={session} setSession={setSession}/>}/><Route path="/tasks" element={session?<Manager key="tasks" token={session.token} kind="tasks"/>:<Navigate to="/login" replace/>}/><Route path="/notes" element={session?<Manager key="notes" token={session.token} kind="notes"/>:<Navigate to="/login" replace/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></main><footer className={styles.footer}>Week 2 · Full Stack Web Development (MERN) · Surajkumar Gond</footer></BrowserRouter>;
}
createRoot(document.getElementById('root')).render(<App/>);
