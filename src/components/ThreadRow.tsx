import {stickerName} from "./stickers";
import { Pin, UsersRound } from "lucide-react";
import moment from "moment";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import useChatStore from "@/store/useStore";

type Props = {
    pinned:boolean;
    togglePin:(id:string)=>void;
    id:string;
    title:string;
    photo?:string;
    index:number;
    members?:number;
    online?:boolean;
};

export default function ThreadRow({pinned,togglePin,id,title,photo,index,members,online}:Props){
    const {user,selectedChat,selectedChatType,selectRoom,activity,drafts}=useChatStore();
    const type=members===undefined?"chat":"group";
    const active=selectedChatType===type && selectedChat===index;
    const {last,unread}=activity[id] || {};
    const initials=title.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase();
    const fallback=members!==undefined ? members+" members" : online?"Active now":"Offline";
    const mine=last?.senderEmail===user?.email;
    const sticker=stickerName(last?.fileName);
    const snippet=!last ? fallback : last.isDeleted ? "Message deleted" :
        (mine?"You: ":"")+(last.messageType==="text"?last.message:sticker?"Sticker · "+sticker:last.fileName || "Attachment");
    return <div className="thread-line"><button className="person" aria-current={active} onClick={()=>selectRoom(type,index)}>
        <span className="portrait">
            <Avatar className={members ? "rounded-xl" : ""}>
                <AvatarImage src={photo} alt=""/>
                <AvatarFallback className={members ? "rounded-xl" : ""}>
                    {members ? <UsersRound size={19}/> : initials}
                </AvatarFallback>
            </Avatar>
            {online && <i aria-label="Online"/>}
        </span>
        <span className="flex-1 min-w-0">
            <strong className="block truncate">{title}</strong>
            <small className="block truncate">{drafts[id]?.trim() && !active
                ? <><em>Draft</em> {drafts[id]}</> : snippet}</small>
        </span>
        <span className="row-meta">
            {last && <time dateTime={last.createdAt}>{moment(last.createdAt).format(moment(last.createdAt).isSame(moment(),"day")?"HH:mm":"MMM D")}</time>}
            {!!unread && !active && <b aria-label={unread+" unread"}>{unread>99?"99+":unread}</b>}
        </span>
    </button>
    <button className="pin-thread" aria-pressed={pinned} aria-label={(pinned?"Unpin ":"Pin ")+title}
        title={pinned?"Unpin conversation":"Pin conversation"} onClick={()=>togglePin(id)}>
        <Pin size={16} fill={pinned?"currentColor":"none"}/>
    </button></div>;
}
