import Sketch from "./Sketch"
import {useEffect, useMemo, useState} from "react"
import {Sunrise, RotateCcw, Undo2, Lightbulb, Check} from "lucide-react"
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from "./ui/dialog"
import useChatStore from "@/store/useStore"
import {dailyStops,localDay,options,solve,stones} from "./trail"
import "./daybreak.css"

function useTabValue<T,>(key:string, initial:T) {
    const [value,setValue] = useState<T>(()=>{
        try {return JSON.parse(sessionStorage.getItem(key) || "null") ?? initial}
        catch {return initial}
    })
    const [failed,setFailed] = useState(false)
    function update(next:T) {
        setValue(next)
        try {sessionStorage.setItem(key,JSON.stringify(next));setFailed(false)}
        catch {setFailed(true)}
    }
    return [value,update,failed] as const
}

const tabs = ["Trail","Focus","Notes","Sketch"]
const fresh = (minutes:number)=>({minutes,left:minutes*60,end:0})
const clock = (seconds:number)=>[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,"0")).join(":")

export default function Daybreak() {
    const account = useChatStore(s=>s.user?.email)
    return <Space key={account || "visitor"} prefix={"daybreak:"+(account || "visitor")+":"}/>
}

function Space({prefix}:{prefix:string}) {
    const [tab,select] = useState("Trail")
    const [open,setOpen] = useState(false)
    const [day,setDay] = useState(localDay)
    const [timer,saveTimer] = useTabValue(prefix+"timer",fresh(25))
    const [now,setNow] = useState(Date.now)
    const remaining = timer.end ? Math.max(0,Math.ceil((timer.end-now)/1000)) : timer.left
    const running = !!timer.end && remaining>0
    useEffect(()=>{
        if(!running) return
        const id = window.setInterval(()=>setNow(Date.now()),1000)
        return ()=>clearInterval(id)
    },[running])
    useEffect(()=>{
        if(!open) return
        const id = window.setInterval(()=>setDay(localDay()),15000)
        return ()=>clearInterval(id)
    },[open])
    function toggle(){
        const time = Date.now()
        setNow(time)
        if(!remaining) saveTimer(fresh(timer.minutes))
        else if(running) saveTimer({...timer,left:Math.max(0,Math.ceil((timer.end-time)/1000)),end:0})
        else saveTimer({...timer,end:time+timer.left*1000})
    }
    return <Dialog open={open} onOpenChange={next=>{setOpen(next);setDay(localDay())}}>
        <DialogTrigger className="daybreak-launch" aria-label="Open Daybreak" title="Daily puzzle, focus timer and notes">
            <Sunrise size={16}/>{running?clock(remaining):remaining?"Daybreak":"Time’s up"}
        </DialogTrigger>
        <DialogContent className="daybreak">
            <DialogTitle className="db-title">Daybreak</DialogTitle>
            <div className="db-tabs">{tabs.map(t=><button key={t} aria-pressed={t===tab} onClick={()=>select(t)}>{t}</button>)}</div>
            <DialogDescription className="db-desc">{tab==="Trail" ?
                "Start at 1. Tap neighboring tiles to visit every square once, passing 2, 3 and 4 in order. Finish at 5. No diagonals." :
                tab==="Focus" ? "Choose a session. The clock keeps going when you close this panel." :
                tab==="Sketch" ? "Draw here or turn on Kaleidoscope for sixfold patterns. Save a PNG before you close this tab." :
                "A scratchpad for this tab. Notes stay here until the tab closes."}</DialogDescription>
            {tab==="Trail" && <Trail key={day} day={day} prefix={prefix}/>}
            {tab==="Focus" && <>
                <div className="db-clock">
                    <span role="timer">{clock(remaining)}</span>
                    <small role="status">{!remaining?"Session complete":running?"In focus":timer.left===timer.minutes*60?"Ready":"Paused"}</small>
                </div>
                <div className="db-actions">{[1,5,15,25].map(n=>
                    <button key={n} disabled={running} aria-pressed={timer.minutes===n} onClick={()=>saveTimer(fresh(n))}>{n} min</button>)}</div>
                <div className="db-actions">
                    <button className="db-primary" onClick={toggle}>{!remaining?"New session":running?"Pause":timer.left===timer.minutes*60?"Start":"Resume"}</button>
                    <button aria-label="Reset timer" onClick={()=>saveTimer(fresh(timer.minutes))}><RotateCcw size={17}/></button>
                </div>
            </>}
            {tab==="Notes" && <Notes prefix={prefix}/>}
            {tab==="Sketch" && <Sketch prefix={prefix}/>}
        </DialogContent>
    </Dialog>
}

function Notes({prefix}:{prefix:string}){
    const [note,write,failed] = useTabValue(prefix+"note","")
    return <>
        <textarea className="db-note" aria-label="Scratchpad" placeholder="What’s on your mind?" maxLength={10000}
            value={note} onChange={e=>write(e.target.value)}/>
        <small>{failed?"Storage unavailable. Copy before leaving.":note?"Saved in this tab":"Empty note"} · {note.match(/\S+/g)?.length || 0} words</small>
    </>
}

function Trail({day,prefix}:{day:number;prefix:string}) {
    const stops = useMemo(()=>dailyStops(day),[day])
    const initial = {day,path:[stops[0]]}
    const [saved,save] = useTabValue(prefix+"trail",initial)
    const path = saved.day===day?saved.path:initial.path
    const [hint,setHint] = useState<number>()
    const done = path.length===16
    const choices = options(path,stops)
    const current = path[path.length-1]
    function change(next:number[]) {
        setHint(undefined)
        save({day,path:next})
    }
    return <>
        <div className="db-board">
            <svg viewBox="0 0 400 400" aria-hidden="true">
                <polyline fill="none" stroke="currentColor" strokeWidth="8" strokeLinejoin="round"
                    points={path.map(i=>[50+100*(i%4),50+100*Math.floor(i/4)].join(",")).join(" ")}/>
            </svg>
            {stones.map(i=>{
                const n=stops.indexOf(i)+1
                return <button key={i} data-visited={path.includes(i)} data-current={i===current}
                    data-hint={i===hint} aria-label={`Tile ${i+1}${n?", stop "+n:""}${i===current?", current":""}${hint===i?", hint":""}`}
                    disabled={!choices.includes(i)} onClick={()=>change([...path,i])}>
                    {n ? <b>{n}</b> : <i/>}
                </button>
            })}
        </div>
        <div className="db-status" role="status">{done?<><Check size={17}/> Trail complete! New puzzle tomorrow.</>:
            hint===-1 || !choices.length ? "No finish from here. Undo a step." :
            hint!==undefined ? "Try the highlighted tile." : "Daily trail · "+path.length+" / 16 tiles"}</div>
        <div className="db-actions">
            <button disabled={path.length===1} onClick={()=>change(path.slice(0,-1))}><Undo2 size={15}/>Undo</button>
            <button disabled={done} onClick={()=>setHint(solve(path,stops)?.[path.length]??-1)}><Lightbulb size={15}/>Hint</button>
            <button aria-label="Restart trail" onClick={()=>change(initial.path)}><RotateCcw size={15}/></button>
        </div>
    </>
}
