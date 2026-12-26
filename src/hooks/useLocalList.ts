import {useState} from "react"
import useChatStore from "@/store/useStore"
import {useToast} from "./use-toast"

export function useLocalList(name:string) {
    const user = useChatStore(state=>state.user)
    const {toast} = useToast()
    const key = "chizzel:"+name+":"+user?.email
    const storage = user?.guest ? sessionStorage : localStorage
    const [items,setItems] = useState<string[]>(()=>{
        try {
            const saved = JSON.parse(storage.getItem(key) || "[]")
            if (Array.isArray(saved)) return saved.filter(value=>typeof value==="string")
        } catch { /* Use an empty list when saved preferences cannot be read. */ }
        return []
    })
    function save(next:string[]) {
        setItems(next)
        try { storage.setItem(key,JSON.stringify(next)) }
        catch { toast({title:"Changes will only last until you leave this page."}) }
    }
    return {items,save}
}

export function usePins(kind:"chat"|"group") {
    const {items,save} = useLocalList("pins:"+kind)
    const pins = new Set(items)
    function toggle(id:string) {
        save(pins.has(id) ? items.filter(item=>item!==id) : [id,...items])
    }
    return {pins,toggle}
}
