import Tour from "./Tour";
import {ArrowDown} from "lucide-react";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {Moon,Sun,Pause,Play,Eye,EyeOff} from "lucide-react";

export function Brand(){
    return <div className="wordmark"><img src="/mark.svg" alt=""/>Chizzel</div>;
}

export function ThemeSwitch(){
    const [dark,setDark]=useState(document.documentElement.classList.contains("dark"));
    useEffect(()=>{
        const sync=(e:StorageEvent)=>{
            if(e.key==="chizzel-theme"){
                document.documentElement.classList.toggle("dark",e.newValue==="dark");
                setDark(e.newValue==="dark");
            }
        };
        window.addEventListener("storage",sync);
        return ()=>window.removeEventListener("storage",sync);
    },[]);
    return <button className="theme-switch" role="switch" aria-checked={dark} aria-label="Dark theme"
        title={dark?"Switch to light":"Switch to dark"} onClick={()=>{
            document.documentElement.classList.toggle("dark",!dark);
            localStorage.setItem("chizzel-theme",dark?"light":"dark");
            setDark(!dark);
        }}><Sun size={16}/><Moon size={16}/></button>;
}

export function Lake({children}:{children?:ReactNode}){
    const canvas=useRef<HTMLCanvasElement>(null);
    const [paused,setPaused]=useState(()=>localStorage.getItem("lake-motion")==="off" ||
        (!localStorage.getItem("lake-motion") && matchMedia("(prefers-reduced-motion: reduce)").matches));
    const elapsed=useRef(0);
    useEffect(()=>{
        const surface=canvas.current!;
        const ctx=surface.getContext("2d");
        if(!ctx || paused)return;
        let frame=0,previous=performance.now();
        function paint(now:number){
            frame=requestAnimationFrame(paint);
            if(now-previous<40 || !ctx)return;
            elapsed.current+=Math.min(80,now-previous)/1000;
            previous=now;
            const t=elapsed.current;
            ctx.clearRect(0,0,800,1000);
            // Short, overlapping glints follow the perspective of the lake.
            for(let i=1;i<=280;i++){
                const depth=(i*.618034+t*.023)%1;
                const x=500+Math.sin(i*723)*(22+depth*100)+8*Math.sin(i+t*1.8);
                ctx.fillStyle="rgba(255,253,238,"+(.52*Math.sin(depth*Math.PI)*Math.pow(Math.sin(i*3.5+t*1.6),6))+")";
                ctx.fillRect(x,697+depth*303,5+depth*20,1+depth);
            }
            const night=document.documentElement.classList.contains("dark");
            if(night){
                for(let i=0;i<64;i++){
                    ctx.fillStyle="rgba(255,255,255,"+(.45+.4*Math.sin(i+1.2*t))+")";
                    ctx.fillRect(i*127%800,i*157%248,1.6,1.6);
                }
            }else{
                // A loose formation, with independent wing beats.
                for(let i=0;i<6;i++){
                    const x=((t*17+535)%1100)-150-i*27;
                    const y=225+Math.sin(t*.22+i)*6+(i%2?1:-1)*i*11;
                    const wing=4*Math.sin(t*5+i*2)-2;
                    ctx.strokeStyle="#373632";ctx.lineWidth=1.6;
                    ctx.beginPath();ctx.moveTo(x-8,y+wing);ctx.quadraticCurveTo(x-4,y-3,x,y+1);
                    ctx.quadraticCurveTo(x+4,y-3,x+8,y+wing);ctx.stroke();
                }
            }
        }
        frame=requestAnimationFrame(paint);
        return ()=>cancelAnimationFrame(frame);
    },[paused]);
    return <section className="lake" data-paused={paused}>
        <div className="landscape" aria-hidden="true"><div className="nightfall"/><div className="fog"/><canvas ref={canvas} width="800" height="1000"/></div>
        {children}
        <button className="motion" aria-label={paused?"Play background":"Pause background"} onClick={()=>{
            localStorage.setItem("lake-motion",paused?"on":"off");setPaused(!paused);
        }}>{paused?<Play size={14} fill="currentColor"/>:<Pause size={14} fill="currentColor"/>}</button>
    </section>;
}

export function AuthLayout({children}:{children:ReactNode}){
    return <main id="access"><div className="entry">
        <Lake><Brand/><div className="scene-caption">Still waters<span>●</span><small className="day-name">Dawn</small><small className="night-name">Midnight</small></div></Lake>
        <section className="entry-panel"><ThemeSwitch/><div className="entry-inner">{children}
            <a className="tour-link" href="#discover">Explore Chizzel <ArrowDown size={16}/></a>
        </div></section>
    </div><Tour/>
    </main>;
}

export function PasswordField({password,change,create=false}:{password:string;change:(s:string)=>void;create?:boolean}){
    const [hidden,setHidden]=useState(true);
    return <div className="secret"><input id="password" required type={hidden?"password":"text"}
        autoComplete={create?"new-password":"current-password"} placeholder={create?"At least 6 characters":"Enter your password"}
        value={password} onChange={e=>change(e.target.value)}/>
        <button type="button" aria-label={hidden?"Show password":"Hide password"} onClick={()=>setHidden(!hidden)}>
            {hidden?<Eye size={18}/>:<EyeOff size={18}/>}
        </button></div>;
}
