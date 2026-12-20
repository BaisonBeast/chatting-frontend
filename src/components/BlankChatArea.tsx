import Games from "./Games";
import {ArrowUpRight,UserPlus} from "lucide-react";
import useChatStore from "@/store/useStore";
import {Lake} from "./Atmosphere";

export default function BlankChatArea(){
    const {user,setInviteOpen,chatList,selectRoom}=useChatStore();
    const partner=chatList.findIndex(chat=>chat.participant.email==="demo_"+user?.email);
    const guest=user?.guest && partner>=0;
    return <Lake>
        <div className="welcome">
            <h1>{guest?"Try a conversation.":"Hello, "+user?.username.split(" ")[0]+"."}</h1>
            <p>{guest?"Send a message here. Open your test partner in another tab to reply or answer a call.":chatList.length?"Choose a conversation or invite a friend.":"Invite a friend to start your first conversation."}</p>
            <div className="flex flex-wrap gap-3">
            {guest ? <button onClick={()=>selectRoom("chat",partner)}>Start chatting <ArrowUpRight size={17}/></button>:
            <button onClick={()=>setInviteOpen(true)}><UserPlus size={17}/> Invite a friend</button>}
                <Games/>
            </div>
        </div>
    </Lake>;
}
