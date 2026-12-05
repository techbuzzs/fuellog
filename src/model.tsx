import {amount,choices,int,metric} from "./types";
import {csvText,dayKey,daysFrom,jsonArray} from "./common";
import type {Inputs,Model} from "./types";
type Fill={day:string;odo:number;units:number;paid:number;full:boolean;vehicle:string;type:string};
const read=(v:Inputs)=>jsonArray(v.fills,600).map(row=>{const r=row as Fill;if(!r||typeof r.vehicle!=="string"||!["Fuel","EV"].includes(r.type)||typeof r.full!=="boolean"||[r.odo,r.units,r.paid].some(n=>!Number.isFinite(n)||n<0)||!r.units)throw Error("Invalid log entry.");daysFrom(r.day,0);return r;});
const money=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n);
export const model:Model={
 initial:{mode:"Trip cost",type:"Fuel",distance:"360",mileage:"16",rate:"105",toll:"650",count:"4",vehicle:"My vehicle",day:dayKey(),odo:"0",units:"30",paid:"3150",full:"true",fills:"[]",report:dayKey().slice(0,7)},autoSave:true,
 fields:[{key:"mode",label:"View",kind:"select",options:choices(["Trip cost","Vehicle logbook"])},{key:"type",label:"Power source",kind:"select",options:choices(["Fuel","EV"])},{key:"distance",label:"Trip distance (km)",kind:"number"},{key:"mileage",label:"Efficiency (km/L or km/kWh)",kind:"number"},{key:"rate",label:"Energy rate (INR/L or INR/kWh)",kind:"number"},{key:"toll",label:"Tolls (INR)",kind:"number"},{key:"count",label:"Passengers",kind:"number",min:1,max:6},
 {key:"vehicle",label:"Vehicle profile"},{key:"day",label:"Fill or charge date"},{key:"odo",label:"Odometer (km)",kind:"number"},{key:"units",label:"Litres or kWh added",kind:"number"},{key:"paid",label:"Amount paid (INR)",kind:"number"},{key:"full",label:"Full tank or full charge",kind:"check"},{key:"report",label:"Spending month (YYYY-MM)"}],
 actions:[{label:"Log fill or charge",apply:v=>{daysFrom(v.day,0);const rows=read(v),odo=amount(v.odo,0,1e8),vehicle=v.vehicle.trim();if(!vehicle||rows.length>=600)throw Error("Enter a vehicle and stay within 600 entries.");if(rows.some(r=>r.vehicle===vehicle&&r.type===v.type&&r.odo>=odo))throw Error("Use an odometer reading greater than this profile's last entry.");return {...v,mode:"Vehicle logbook",fills:JSON.stringify([...rows,{day:v.day,odo,units:amount(v.units,.001,10000),paid:amount(v.paid),full:v.full==="true",vehicle,type:v.type}])};}}],
 run(v){
  if(v.mode==="Trip cost"){
   const km=amount(v.distance,.01,1e7),units=km/amount(v.mileage,.01,10000),cost=units*amount(v.rate)+amount(v.toll),each=cost/int(v.count,1,6);
   const text="🚗 Trip cost · "+km+" km\nTotal "+money(cost)+"\nEach "+money(each)+" · "+v.count+" people";
   return {metrics:[metric("Trip cost",money(cost)),metric("Cost per km",money(cost/km)),metric("Per passenger",money(each)),metric(v.type==="EV"?"kWh required":"Litres required",units.toFixed(2))],text,view:<a href={"https://wa.me/?text="+encodeURIComponent(text)} target="_blank" rel="noreferrer">Open WhatsApp draft</a>};
  }
  daysFrom(v.report+"-01",0);
  const entries=read(v).filter(r=>r.vehicle===v.vehicle&&r.type===v.type).sort((a,b)=>a.odo-b.odo),efficiency:{km:number;ratio:number;cost:number}[]=[];
  let last:Fill|undefined,units=0,paid=0;
  for(const fill of entries){units+=fill.units;paid+=fill.paid;if(!fill.full)continue;if(last&&fill.odo>last.odo)efficiency.push({km:fill.odo,ratio:(fill.odo-last.odo)/units,cost:paid/(fill.odo-last.odo)});last=fill;units=0;paid=0;}
  const h=["Date","Odometer (km)","Volume or charge","INR paid","Full"],rows=entries.map(r=>[r.day,r.odo,r.units,r.paid,r.full?"Yes":"No"]);
  const month=entries.filter(r=>r.day.startsWith(v.report+"-")).reduce((n,r)=>n+r.paid,0),tail=efficiency.at(-1);
  const max=Math.max(1,...efficiency.map(e=>e.ratio));
  return {metrics:[metric("Monthly spend",money(month)),metric("Last full-to-full efficiency",tail?tail.ratio.toFixed(2)+(v.type==="EV"?" km/kWh":" km/L"):"—"),metric("Last full-to-full cost/km",tail?money(tail.cost):"—")],table:{headers:h,rows},
   view:<svg className="bench-chart" viewBox="0 0 520 180" role="img" aria-label="Full-to-full efficiency readings"><path d={efficiency.map((e,i)=>(i?"L":"M")+(25+460*i/Math.max(1,efficiency.length-1))+" "+(150-120*e.ratio/max)).join(" ")} fill="none" stroke="var(--accent)" strokeWidth="4"/></svg>,
   filename:"vehicle-log.csv",blob:new Blob([csvText([h,...rows])],{type:"text/csv;charset=utf-8"}),caption:"A full-to-full interval includes partial fills since its preceding full entry."};
 }
};
