import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getGroomerSchedule, setGroomerSchedule } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { datePart, formatLocalDateTime, todayKey } from '@/lib/dates';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/form';
import { Notice, QueryState } from '@/ui/QueryState';
import { WEEKDAY_NAMES } from './stats';
import { adminKeys } from './data';
const short = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const defaults = { start:'09:00', end:'18:00', hasBreak:true, breakStart:'13:00', breakEnd:'14:00' };
const sameTime = (a,b) => a.start===b.start && a.end===b.end && a.hasBreak===b.hasBreak && (!a.hasBreak || (a.breakStart===b.breakStart && a.breakEnd===b.breakEnd));
const minutes = (s) => { const [h,m] = s.split(':').map(Number); return h*60+m; };
function patternFrom(rows) {
  const today = todayKey();
  const active = rows.filter(r => r.isActive !== false && (!r.validTo || datePart(r.validTo)>=today));
  const starts = [...new Set(active.map(r=>datePart(r.validFrom)))].sort();
  const period = starts.filter(s=>s<=today).at(-1) ?? starts[0];
  const current = active.filter(r=>datePart(r.validFrom)===period);
  const days = {}; let complex = false;
  for(let d=1;d<=7;d++) {
    const list=current.filter(r=>r.dayOfWeek===d).sort((a,b)=>a.startTime.localeCompare(b.startTime));
    if(!list.length) continue;
    if(list.length>2) complex=true;
    days[d]={...defaults,start:list[0].startTime.slice(0,5),end:list.at(-1).endTime.slice(0,5),hasBreak:list.length>1, ...(list.length>1?{breakStart:list[0].endTime.slice(0,5),breakEnd:list[1].startTime.slice(0,5)}:{})};
  }
  return {days,slot:current[0]?.slotDurationMinutes??30,complex};
}
function TimeFields({value,onChange}) {
  const field=(key,label)=><Field label={label}>{props=><input {...props} type="time" required value={value[key]} onChange={e=>onChange({...value,[key]:e.target.value})}/>}</Field>;
  return <div className="schedule-time-grid"><div><strong>Рабочее время</strong><div className="form-row">{field('start','Начало')}{field('end','Окончание')}</div></div><div><div className="schedule-break-heading"><strong>Перерыв</strong><label className="checkbox"><input type="checkbox" checked={value.hasBreak} onChange={e=>onChange({...value,hasBreak:e.target.checked})}/> Есть перерыв</label></div>{value.hasBreak&&<div className="form-row">{field('breakStart','Начало')}{field('breakEnd','Окончание')}</div>}</div></div>;
}
function EditorForm({groomer,initial}) {
  const first=Object.values(initial.days)[0]??defaults;
  const [common,setCommon]=useState(first);
  const [days,setDays]=useState(initial.days);
  const [advanced,setAdvanced]=useState(false);
  const [mixed,setMixed]=useState(Object.values(initial.days).some(d=>!sameTime(d,first)));
  const [validFrom,setValidFrom]=useState(todayKey()); const [validTo,setValidTo]=useState(''); const [error,setError]=useState('');
  const effective=Object.entries(days).map(([day,v])=>[day,advanced?v:common]);
  const valid=v=>v.start&&v.end&&v.start<v.end&&(!v.hasBreak||(v.start<v.breakStart&&v.breakStart<v.breakEnd&&v.breakEnd<v.end));
  const total=effective.reduce((sum,[,v])=>sum+(valid(v)?minutes(v.end)-minutes(v.start)-(v.hasBreak?minutes(v.breakEnd)-minutes(v.breakStart):0):0),0);
  const save=useApiMutation(()=>setGroomerSchedule(groomer.id,{validFrom,validTo:validTo||null,slotDurationMinutes:initial.slot,days:effective.map(([day,v])=>({dayOfWeek:Number(day),intervals:(v.hasBreak?[[v.start,v.breakStart],[v.breakEnd,v.end]]:[[v.start,v.end]]).map(([s,e])=>({startTime:s+':00',endTime:e+':00'}))}))}),{invalidate:[adminKeys.schedule(groomer.id),['slots'],['week-calendar']]});
  const toggle=d=>setDays(old=>{const next={...old}; if(next[d])delete next[d];else next[d]={...common};return next;});
  return <form className="schedule-simple" onSubmit={e=>{e.preventDefault();const problem=mixed&&!advanced?'Откройте расширенные настройки или примените единый шаблон.':!effective.length?'Выберите рабочие дни.':effective.some(([,v])=>!valid(v))?'Проверьте рабочее время и перерыв: перерыв должен находиться внутри рабочего дня.':'';setError(problem);if(!problem)save.mutate();}}>
    <style>{`.schedule-simple .schedule-time-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:12px}.schedule-simple .schedule-break-heading{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px}.schedule-simple .schedule-break-heading .checkbox{margin:0}.schedule-simple .schedule-template{padding:16px}.schedule-simple .schedule-time-grid .form-row{margin-top:8px}.schedule-simple .weekly-hours span{font-size:.85em}@media(max-width:700px){.schedule-simple .schedule-time-grid{grid-template-columns:1fr}}`}</style>
    <fieldset disabled={save.isPending}>
      <div className="form-row"><Field label="Действует с">{p=><input {...p} type="date" required min={todayKey()} value={validFrom} onChange={e=>setValidFrom(e.target.value)}/>}</Field><Field label="Действует по (необязательно)">{p=><input {...p} type="date" min={validFrom} value={validTo} onChange={e=>setValidTo(e.target.value)}/>}</Field></div>
      <div className="individual-day schedule-template">
        <strong>Рабочие дни</strong><div className="weekday-picker">{short.map((name,i)=><button type="button" key={name} aria-pressed={!!days[i+1]} onClick={()=>toggle(i+1)}>{name}</button>)}</div>
        <div className="actions"><Button variant="secondary" onClick={()=>{if(!advanced){if(!mixed)setDays(Object.fromEntries(effective.map(([d])=>[d,{...common}])));setAdvanced(true);}else if(window.confirm('Заменить индивидуальные часы общим графиком?')){setMixed(false);setAdvanced(false);}}}>{advanced?'Единый шаблон':'Расширенные настройки'}</Button></div>
        {!advanced?<><p>Единый шаблон для всех выбранных рабочих дней.</p>{mixed&&<><Notice kind="warning" message="У мастера сохранены разные часы по дням. Откройте расширенные настройки, чтобы сохранить их, или явно примените единый шаблон."/><Button variant="secondary" onClick={()=>setMixed(false)}>Применить единый шаблон</Button></>}<TimeFields value={common} onChange={setCommon}/></>:<><p>Настройте время отдельно для каждого рабочего дня.</p>{effective.map(([d,v])=><div className="individual-day" key={d}><strong>{WEEKDAY_NAMES[d-1]}</strong><TimeFields value={v} onChange={value=>setDays(old=>({...old,[d]:value}))}/></div>)}</>}
      </div>
      <p className="weekly-hours">Рабочее время в неделю: <strong>{effective.some(([,v])=>!valid(v))?'Проверьте время':`${Math.floor(total/60)} ч ${total%60} мин`}</strong> <span>· {effective.length} раб. дн. · без учёта времени перерывов</span></p>
    </fieldset>
    <Notice kind="warning" message={initial.complex?'В старом графике есть несколько перерывов. Проверьте часы перед сохранением: новая форма поддерживает один перерыв в день.':''}/><Notice kind="error" message={error||save.error?.message}/>
    {(save.error?.data?.conflicts??[]).map(c=><p key={c.id}>Запись на {formatLocalDateTime(c.startDatetime)} не попадает в новый график</p>)}
    <Notice message={save.isSuccess?'График сохранён.':''}/><div className="actions actions-end"><Button type="submit" disabled={save.isPending || (mixed && !advanced)}>Сохранить график</Button></div>
  </form>;
}
export function ScheduleEditor({groomer}) {
  const schedule=useQuery({queryKey:adminKeys.schedule(groomer.id),queryFn:({signal})=>getGroomerSchedule(groomer.id,{signal})});
  return <QueryState query={schedule}>{rows=><EditorForm groomer={groomer} initial={patternFrom(rows)}/>}</QueryState>;
}
