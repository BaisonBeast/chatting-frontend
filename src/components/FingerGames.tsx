import {powers,gestures,poseLatch,recognize,type Power} from "./duelPowers"
import {Zap,ShieldPlus,HeartPulse} from "lucide-react"
import {knightWorld} from "./knight"
import {useEffect,useRef,useState} from "react"
import {Camera,Pointer} from "lucide-react"
import {world,type Point,type GameKind} from "./fingerWorld"
import "./fingerGames.css"

export function Knight(){return <FingerGame kind="knight"/>}
export function Snapjaw(){return <FingerGame kind="snap"/>}
export function Fireflies(){return <FingerGame kind="hunt"/>}

type Hud={score:number;status:string;over:boolean;lives:number;hp?:number;armor?:number;combo?:number;best?:number;spent?:Power[];protectedHit?:boolean}
function Health({name,value}:{name:string;value:number}){
    return <div className="duel-life">
        <strong>{name}<small>{value}/5</small></strong>
        <div role="meter" aria-label={name+" health"} aria-valuemin={0} aria-valuemax={5} aria-valuenow={value}>
            {[1,2,3,4,5].map(n=><i key={n} data-live={n<=value}/>)}
        </div>
    </div>
}

function FingerGame({kind}:{kind:GameKind|"knight"}){
    const canvas=useRef<HTMLCanvasElement>(null)
    const video=useRef<HTMLVideoElement>(null)
    const command=useRef<Power>()
    const pointer=useRef<Point>()
    const [mode,setMode]=useState<"camera"|"touch">()
    const [round,replay]=useState(0)
    const [error,setError]=useState("")
    const [hud,update]=useState<Hud>({score:0,status:"",over:false,lives:3})
    useEffect(()=>{
        if(!mode) return
        const screen=canvas.current!,feed=video.current!
        let stream:MediaStream|undefined
        let detector:Awaited<ReturnType<typeof import("./handTracker").createTracker>>|undefined
        let frame=0,closed=false,last=0,scanned=-100,seen=-1000
        let tip:Point|undefined,knuckle:Point|undefined
        const readPose=poseLatch()
        let previous=""
        const tick=kind==="knight"?knightWorld(screen.getContext("2d")!):world(screen.getContext("2d")!,kind)
        function stop(){
            closed=true
            cancelAnimationFrame(frame)
            stream?.getTracks().forEach(track=>track.stop())
            feed.srcObject=null
            detector?.close()
            detector=undefined
            pointer.current=undefined
            command.current=undefined
        }
        function fail(){
            if(closed) return
            stop()
            setMode(undefined)
            setError("Camera or hand tracking unavailable. Allow camera access or play with touch.")
        }
        function paint(ms:number){
            if(closed) return
            if(mode==="camera" && detector && feed.readyState>=2 && ms-scanned>=55){
                scanned=ms
                try {
                    const hand=detector.detectForVideo(feed,ms).landmarks[0]
                    let pose:Power|undefined
                    if(hand){
                        // Match the video’s mirrored, square center crop for both landmarks.
                        const ratio=feed.videoWidth/feed.videoHeight
                        const project=(p:Point)=>({
                            x:(.5+(.5-p.x)*Math.max(1,ratio))*screen.width,
                            y:(.5+(p.y-.5)*Math.max(1,1/ratio))*screen.height
                        })
                        const finger=project(hand[8])
                        if(finger.x>=0 && finger.x<=screen.width && finger.y>=0 && finger.y<=screen.height){
                            tip=finger
                            knuckle=project(hand[6])
                            if(kind==="knight") pose=recognize(hand.map(project))
                            seen=ms
                        }
                    }
                    const cast=readPose(pose,ms)
                    if(cast) command.current=cast
                } catch {fail();return}
            }
            const active=mode==="touch"?pointer.current:ms-seen<160?tip:undefined
            const result=tick(ms/1000,last?(ms-last)/1000:0,active,knuckle,command.current)
            command.current=undefined
            last=ms
            const label=JSON.stringify(result)
            if(label!==previous){update(result);previous=label}
            if(result.over){stop();return}
            frame=requestAnimationFrame(paint)
        }
        async function start(){
            if(mode==="camera"){
                stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:640},height:{ideal:480}},audio:false})
                if(closed){stream.getTracks().forEach(track=>track.stop());return}
                stream.getVideoTracks()[0].onended=fail
                feed.srcObject=stream
                await feed.play()
                if(closed) return
                const {createTracker}=await import("./handTracker")
                if(closed) return
                const model=await createTracker()
                if(closed){model.close();return}
                detector=model
            }
            frame=requestAnimationFrame(paint)
        }
        function hide(){
            if(document.hidden){stop();setMode(undefined)}
        }
        document.addEventListener("visibilitychange",hide)
        start().catch(fail)
        return ()=>{document.removeEventListener("visibilitychange",hide);stop()}
    },[mode,kind,round])
    function point(e:React.PointerEvent<HTMLCanvasElement>){
        if(mode!=="touch") return
        const box=e.currentTarget.getBoundingClientRect()
        pointer.current={x:(e.clientX-box.left)/box.width*800,y:(e.clientY-box.top)/box.height*800}
    }
    function begin(next:"camera"|"touch"){
        setError("")
        update({score:0,status:next==="camera"?"Loading hand tracking…":"Move inside the arena",over:false,lives:kind==="knight"?5:3})
        if(mode===next) replay(n=>n+1)
        setMode(next)
    }
    if(!mode) return <div className="finger-setup">
        <button onClick={()=>begin("camera")}><Camera size={19}/>Play with camera</button>
        <button onClick={()=>begin("touch")}><Pointer size={19}/>Touch or mouse</button>
        {kind==="knight" && <small>Each power works once per duel. Tap a power or hold its gesture for half a second. Open palm breaks the shield, a fist blocks the next hit, and a V sign restores up to two health.</small>}
        <small>Keep your hand in view and point with your index finger. Camera frames stay on this device. The first play downloads about 21 MB for tracking.</small>
        {error && <p role="alert">{error}</p>}
    </div>
    return <>
        {kind==="knight" ? <div className="duel-bars">
            <Health name="You" value={hud.lives}/>
            <span>VS</span>
            <Health name="Knight" value={hud.hp??5}/>
        </div> : <div className="finger-hud"><b>Score {hud.score}</b><span role="status">{hud.status}</span>
            {kind!=="hunt" && <b aria-label={hud.lives+" lives"}>{"♥".repeat(hud.lives)}</b>}</div>}
        <div className="finger-field">
            <video muted playsInline ref={video} hidden={mode!=="camera"||hud.over}/>
            <canvas width="800" height="800" ref={canvas} aria-label="Game arena"
                onPointerDown={point} onPointerMove={point}
                onPointerLeave={()=>pointer.current=undefined}
                onPointerUp={e=>{if(e.pointerType!=="mouse")pointer.current=undefined}}
                onPointerCancel={()=>pointer.current=undefined}/>
            {kind==="knight" && <div className="duel-overlay">
                <div><span>{hud.score} pts</span><span>Shield {(hud.armor??2)}/2</span></div>
                {hud.over ? <section>
                    <strong>{hud.status}</strong>
                    <span>Best combo ×{hud.best}</span>
                    <button onClick={()=>begin(mode)}>Rematch</button>
                </section> : <b role="status">{hud.status}{(hud.combo??0)>1 && <em> ×{hud.combo}</em>}</b>}
            </div>}
        </div>
        {kind==="knight" && !hud.over && <div className="duel-powers" role="group" aria-label="Powers · one use each">
            {powers.map((power,index)=>{
                const Icon=[Zap,ShieldPlus,HeartPulse][index]
                const used=hud.spent?.includes(power)
                const active=power==="Barrier" && hud.protectedHit
                const blocked=power==="Heal" && hud.lives>=5 || power==="Shockwave" && hud.armor===0
                const help=["Break shield","Block one hit","+2 HP"][index]
                return <button key={power} disabled={used || blocked || !hud.spent}
                    aria-label={power} title={help+" · "+gestures[power]} data-active={active}
                    onClick={()=>command.current=power}>
                    <Icon size={18}/>{power}
                    <small>{active?"Protected":used?"Used":blocked?(power==="Heal"?"Full HP":"No shield"):mode==="camera"?gestures[power]:help}</small>
                </button>
            })}
        </div>}
        <button className="game-reset" onClick={()=>setMode(undefined)}>{hud.over?"Change controls":mode==="camera"?"Stop camera":"Change controls"}</button>
    </>
}
