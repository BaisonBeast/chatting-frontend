import {useState} from "react"
import {Sticker} from "lucide-react"
import {Popover,PopoverContent,PopoverTrigger} from "./ui/popover"
import {stickers,stickerFile} from "./stickers"
import {useToast} from "@/hooks/use-toast"
import "./stickers.css"

export default function StickerPicker({send,onOpen}:{send:(file:File)=>Promise<void>;onOpen:()=>void}){
    const [open,setOpen]=useState(false)
    const [busy,setBusy]=useState(false)
    const {toast}=useToast()
    async function choose(item:typeof stickers[number]){
        if(busy) return
        setBusy(true)
        try {
            await send(await stickerFile(item))
            setOpen(false)
        } catch {
            toast({title:"Couldn’t send sticker",description:"Please try again.",variant:"destructive"})
        } finally {setBusy(false)}
    }
    return <Popover open={open} onOpenChange={next=>{if(next) onOpen();setOpen(next)}}>
        <PopoverTrigger className="icon-tool" title="Stickers" aria-label="Stickers" disabled={busy}>
            <Sticker size={20}/>
        </PopoverTrigger>
        <PopoverContent className="sticker-picker" side="top" align="center" collisionPadding={10} sideOffset={12} aria-label="Sticker picker">
            <header><strong>Stickers</strong><small role="status">{busy?"Sending…":"Tap to send"}</small></header>
            <div>{stickers.map(item=><button key={item.name} aria-label={"Send sticker: "+item.name}
                title={item.name} disabled={busy} onClick={()=>choose(item)}>
                <img src={item.src} alt="" draggable={false}/>
            </button>)}</div>
        </PopoverContent>
    </Popover>
}
