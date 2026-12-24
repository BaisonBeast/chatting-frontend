import {useEffect, useState, type ReactNode} from "react"
import axios from "@/services/api"

export function useDirectory<T>(url:string, receive:(items:T[])=>void, email?:string) {
    const [state,setState] = useState<"loading"|"ready"|"failed">("loading")
    const [attempt,setAttempt] = useState(0)
    useEffect(()=>{
        const controller = new AbortController()
        const {signal} = controller
        axios.get(url,{signal, params:email ? {email} : undefined}).then(({data})=>{
            if (signal.aborted) return
            if (!Array.isArray(data.data)) throw new Error("Invalid list")
            receive(data.data)
            setState("ready")
        }).catch(()=>{
            if (!signal.aborted) setState("failed")
        })
        return ()=>controller.abort()
    },[url,email,attempt,receive])
    return {state,retry:()=>{setState("loading");setAttempt(n=>n+1)}}
}

export function DirectoryContent({state,retry,label,rows,children}:ReturnType<typeof useDirectory> & {
    label:string; rows:number; children:ReactNode
}) {
    if (state==="failed") return <div className="no-results" role="alert">
        Couldn’t load {label}. <button className="underline p-2" onClick={retry}>Retry</button>
    </div>
    if (state==="ready") return <>{children}</>
    return <div role="status" className="skeleton">
        <span className="sr-only">Loading {label}</span>
        {Array.from({length:rows},(_,i)=><div key={i} className="ghost-person" aria-hidden="true">
            <i/><div><i style={{width:[58,45,70][i%3]+"%"}}/><i/></div>
        </div>)}
    </div>
}

export function ThreadSkeleton(){
    return <div className="skeleton ghost-thread" role="status">
        <span className="sr-only">Loading messages</span>
        {[38,58,32,47,62,40].map((width,i)=>
            <i aria-hidden="true" key={i} style={{width:width+"%"}}/>)}
    </div>
}
