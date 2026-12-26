import {stickerName} from "./stickers";
import {QuickReplies} from "./QuickReplies"
import {useRef, useState} from "react"
import moment from "moment"
import {Coins, Dice5, MessageCircle, Search, Star} from "lucide-react"
import {Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger} from "./ui/dialog"
import type {Message} from "@/interfaces/message.interface"
import "./chatTools.css"

import {nextPrompt} from "./prompts"

export function appendIdea(old:string, idea:string) {
    return old.trim() ? old+"\n"+idea : idea
}

export function findMessages(messages:Message[], stars:Set<string>, filter:string, query:string) {
    const term = query.trim().toLowerCase()
    return messages.filter(m => !m.isDeleted &&
        (filter !== "Starred" || stars.has(m._id)) &&
        (filter !== "Links" || (m.messageType === "text" && /\bhttps?:\/\/[^\s]+/i.test(m.message))) &&
        (filter !== "Files" || m.messageType !== "text") &&
        [label(m), m.messageType, m.senderEmail].some(value => value.toLowerCase().includes(term))
    ).reverse()
}

function label(m:Message) {
    const sticker=stickerName(m.fileName)
    if(sticker) return "Sticker · "+sticker
    return m.messageType === "text" ? m.message : m.fileName || m.messageType
}

interface Props {
    messages:Message[]
    stars:Set<string>
    email?:string
    insert:(value:string)=>void
}

export default function ChatTools({messages,stars,email,insert}:Props) {
    const movingFocus = useRef(false)
    const [open,setOpen] = useState(false)
    const [filter,setFilter] = useState("All")
    const [query,setQuery] = useState("")
    const [idea,setIdea] = useState("")
    const results = open && filter !== "Replies" && filter !== "Fun" ? findMessages(messages,stars,filter,query) : []
    function addDraft(value:string) {
        movingFocus.current = true
        insert(value)
        setOpen(false)
    }
    function prompt() {
        setIdea(nextPrompt(idea))
    }
    function jump(id:string) {
        movingFocus.current = true
        setOpen(false)
        requestAnimationFrame(()=>{
            const target = document.getElementById("message-"+id)
            target?.scrollIntoView({block:"center"})
            target?.focus({preventScroll:true})
        })
    }
    return <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger title="Search, quick replies and fun" aria-label="Chat tools"><Search size={19}/></DialogTrigger>
        <DialogContent className="chat-tools" onCloseAutoFocus={event=>{
            if (movingFocus.current) event.preventDefault()
            movingFocus.current = false
        }}>
            <div>
                <DialogTitle className="tools-title">Chat tools</DialogTitle>
                <DialogDescription className="tools-note">{filter==="Replies" ? "Save short replies in this browser. Choose one to add it to your draft. Guest replies last for this tab." : filter==="Fun" ? "Preview a result, then add it to your draft." :
                    filter==="Starred" ? "Stars stay in this browser. Guest stars last for this tab." : "Search this conversation by text, file name or email."}</DialogDescription>
            </div>
            <div className="tools-row">
                {["All","Starred","Files","Links","Replies","Fun"].map(tab=><button key={tab} aria-pressed={tab===filter}
                    onClick={()=>setFilter(tab)}>{tab}</button>)}
            </div>
            {filter==="Replies" ? <QuickReplies insert={addDraft}/> : filter==="Fun" ? <>
                <div className="tools-row">
                    <button onClick={prompt}><MessageCircle size={18}/>Ask</button>
                    <button onClick={()=>setIdea("🎲 I rolled a "+(1+Math.floor(Math.random()*6))+"!")}><Dice5 size={18}/>Roll</button>
                    <button onClick={()=>setIdea(Math.random()<.5?"🪙 Heads!":"🪙 Tails!")}><Coins size={18}/>Flip</button>
                </div>
                <p className="idea" role="status">{idea || "Try a conversation starter, roll a die or flip a coin."}</p>
                {idea && <button className="add-idea" onClick={()=>addDraft(idea)}>Add to draft</button>}
            </> : <>
                <input type="search" aria-label="Search this chat" placeholder="Search this chat" value={query}
                    onChange={e=>setQuery(e.target.value)}/>
                <div className="tool-results">
                    {!results.length && <p role="status">{query.trim() ? "No matches in this view." : filter==="Starred" ?
                        "Open a message’s ⋮ menu and choose Star message." : filter==="Links" ? "No links shared yet." : filter==="Files" ? "No shared files yet." : "No messages yet."}</p>}
                    {results.map(m=><button key={m._id} onClick={()=>jump(m._id)}>
                        <small>{stars.has(m._id) && <Star size={13} fill="currentColor"/>}
                            <span className="truncate">{m.senderEmail===email?"You":m.senderEmail}</span>
                            <time>{moment(m.createdAt).format("D MMM YYYY · HH:mm")}</time></small>
                        <span className="line-clamp-2">{label(m)}</span>
                    </button>)}
                </div>
            </>}
        </DialogContent>
    </Dialog>
}
