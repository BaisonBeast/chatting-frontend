import {useRef,useState,type PointerEvent} from "react"
import {Download,Eraser,Flower2,Redo2,Trash2,Undo2,Check} from "lucide-react"
import "./sketch.css"

const palette = {Ink:"#202937",Ocean:"#346bc5",Leaf:"#178066",Berry:"#c04470",Amber:"#de832a",Iris:"#8055bd"}
const paper = "#fffaf0"
type Stroke = {d:string; color:string; width:number; copies:number}
type History = {lines:Stroke[]; cursor:number}
const empty:History = {lines:[],cursor:0}

function read(key:string):History {
    try {return JSON.parse(sessionStorage.getItem(key) || "null") ?? empty}
    catch {return empty}
}

function point(event:PointerEvent<SVGSVGElement>) {
    const rect=event.currentTarget.getBoundingClientRect()
    return [Math.round((event.clientX-rect.left)*600/rect.width),Math.round((event.clientY-rect.top)*600/rect.height)].join(" ")
}

export default function Sketch({prefix}:{prefix:string}) {
    const key=prefix+"sketch"
    const [history,setHistory]=useState(()=>read(key))
    const [error,setError]=useState("")
    const [color,choose]=useState(palette.Ink)
    const [size,resize]=useState(6)
    const [radial,toggle]=useState(false)
    const [stroke,draw]=useState<Stroke>()
    const pointer=useRef<number>()
    const {lines,cursor}=history
    const visible=lines.slice(0,cursor)
    if(stroke) visible.push(stroke)
    function save(next:History) {
        setHistory(next)
        try {sessionStorage.setItem(key,JSON.stringify(next));setError("")}
        catch {setError("Tab storage full. Download your drawing before leaving.")}
    }
    function add(line:Stroke) {
        save({lines:[...lines.slice(0,cursor),line],cursor:cursor+1})
    }
    function start(event:PointerEvent<SVGSVGElement>){
        if(event.button!==0 || pointer.current!==undefined) return
        event.currentTarget.setPointerCapture(event.pointerId)
        pointer.current=event.pointerId
        draw({d:"M"+point(event)+"l.01 0",color,width:color===paper?size*3:size,copies:radial?6:1})
    }
    function move(event:PointerEvent<SVGSVGElement>){
        if(pointer.current!==event.pointerId) return
        const segment="L"+point(event)
        draw(old=>old && {...old,d:old.d+segment})
    }
    function finish(event:PointerEvent<SVGSVGElement>){
        if(pointer.current!==event.pointerId) return
        pointer.current=undefined
        if(stroke) add(stroke)
        draw(undefined)
    }
    function download(){
        const canvas=document.createElement("canvas")
        canvas.width=canvas.height=1200
        const ctx=canvas.getContext("2d")
        if(!ctx) return setError("Couldn’t prepare your drawing.")
        ctx.fillStyle=paper
        ctx.fillRect(0,0,1200,1200)
        ctx.scale(2,2)
        ctx.lineCap=ctx.lineJoin="round"
        for(const line of visible){
            ctx.strokeStyle=line.color
            ctx.lineWidth=line.width
            ctx.save()
            const path=new Path2D(line.d)
            for(let i=0;i<line.copies;i++){
                ctx.stroke(path)
                ctx.translate(300,300)
                ctx.rotate(Math.PI/3)
                ctx.translate(-300,-300)
            }
            ctx.restore()
        }
        const link=document.createElement("a")
        link.download="daybreak-sketch.png"
        link.href=canvas.toDataURL("image/png")
        link.click()
    }
    return <div className="sketch">
        <div className="sketch-palette">
            {Object.entries(palette).map(([name,value])=><button key={name} style={{background:value}} aria-label={name}
                aria-pressed={color===value} onClick={()=>choose(value)}>{color===value && <Check size={16}/>}</button>)}
            <button title="Eraser" aria-pressed={color===paper} onClick={()=>choose(paper)}><Eraser size={17}/></button>
        </div>
        <div className="sketch-settings">
            <input type="range" min="2" max="24" value={size} aria-label="Brush size" onChange={e=>resize(Number(e.target.value))}/>
            <button aria-pressed={radial} onClick={()=>toggle(!radial)}><Flower2 size={16}/> Kaleidoscope</button>
        </div>
        <svg className="sketch-paper" viewBox="0 0 600 600" aria-label="Drawing pad" style={{background:paper}}
            onPointerDown={start} onPointerMove={move} onLostPointerCapture={finish}
            onPointerUp={finish} onPointerCancel={finish}>
            {visible.map((line,index)=><g key={index} fill="none" stroke={line.color} strokeWidth={line.width} strokeLinecap="round" strokeLinejoin="round">
                {Array.from({length:line.copies},(_,i)=><path key={i} d={line.d} transform={`rotate(${i*60} 300 300)`}/>)}
            </g>)}
        </svg>
        <div className="sketch-tools">
            <button title="Undo stroke" disabled={!cursor} onClick={()=>save({lines,cursor:cursor-1})}><Undo2 size={17}/></button>
            <button title="Redo stroke" disabled={cursor===lines.length} onClick={()=>save({lines,cursor:cursor+1})}><Redo2 size={17}/></button>
            <button title="Clear drawing" disabled={!cursor} onClick={()=>add({color:paper,d:"M0 300H600",width:900,copies:1})}><Trash2 size={17}/></button>
            <button disabled={!cursor} onClick={download}><Download size={16}/>Save PNG</button>
        </div>
        {error && <small role="alert">{error}</small>}
    </div>
}
