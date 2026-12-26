import {useState} from "react"
import {ArrowUpRight, Trash2} from "lucide-react"
import {useLocalList} from "@/hooks/useLocalList"

export function QuickReplies({insert}:{insert:(text:string)=>void}) {
    const {items,save} = useLocalList("replies")
    const [text,setText] = useState("")
    const value = text.trim()
    const duplicate = items.includes(value)
    return <div className="quick-replies">
        <form onSubmit={event=>{
            event.preventDefault()
            if (!value || duplicate) return
            save([value,...items])
            setText("")
        }}>
            <input aria-label="New quick reply" maxLength={500} placeholder="I’ll call you in five." value={text}
                onChange={event=>setText(event.target.value)}/>
            <button className="add-idea" disabled={!value || duplicate}>Save</button>
        </form>
        {duplicate && <small role="status">Already saved.</small>}
        <div className="tool-results">
            {items.map(reply=><div className="reply-line" key={reply}>
                <button onClick={()=>insert(reply)} title="Add to draft">{reply}<ArrowUpRight size={16}/></button>
                <button aria-label={"Remove reply: "+reply} onClick={()=>save(items.filter(item=>item!==reply))}><Trash2 size={16}/></button>
            </div>)}
        </div>
    </div>
}
