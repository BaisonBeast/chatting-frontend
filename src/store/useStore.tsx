import { create } from "zustand";
import { Message, Messages } from "../interfaces/message.interface";
import { SingleChat } from "../interfaces/chat.interface";

export interface User {
    guest?: boolean;
    id: string;
    email: string;
    username: string;
    profilePic: string;
    background: number;
    token: string;
}

type Activity = Record<string,{last?:Message;unread:number}>;
function updatePreview(activity:Activity,id:string,change:Partial<Message>):Activity {
    const entry=Object.entries(activity).find(([,value])=>value.last?._id===id);
    if(!entry) return activity;
    const [key,value]=entry;
    return {...activity,[key]:{...value,last:{...value.last!,...change}}};
}

interface ChatStore {
    activity: Activity;
    drafts: Record<string,string>;
    writeDraft: (id:string,value:string | ((prev:string)=>string))=>void;
    remember: (id:string,last:Message|undefined,unread:boolean)=>void;
    selectRoom: (type:"chat"|"group",index:number)=>void;
    user: null | User;
    messages: Messages;
    chatList: SingleChat[];
    selectedChat: number;
    setSelectedChat: (indx: number) => void;
    addMessage: (newMessage: Message) => void;
    addChat: (chat: SingleChat) => void;
    setMessages: (messages: Messages) => void;
    setUser: (user: User | null) => void;
    setChatList: (chatList: SingleChat[]) => void;
    removeChat: (chatId: string) => void;
    addLike: (messageId: string, name: string) => void;
    editMessage: (messageId: string, text: string) => void;
    deleteMessage: (messageId: string) => void;
    onlineUsers: string[];
    setOnlineUsers: (users: string[]) => void;
    groupList: any[];
    setGroupList: (groupList: any[]) => void;
    addGroup: (group: any) => void;
    selectedChatType: "chat" | "group";
    setSelectedChatType: (type: "chat" | "group") => void;
    isInviteOpen: boolean;
    setInviteOpen: (open: boolean) => void;
    isChatListOpen: boolean;
    setChatListOpen: (open: boolean) => void;
}

const params = new URLSearchParams(window.location.search);
const isSimulator = params.get("simulator") === "true";
const guestKey = "chizzel-guest";
const simulatorKey = "chizzel-simulator";
const initUser = (): User | null => {
    const saved = isSimulator ? sessionStorage.getItem(simulatorKey)
        : sessionStorage.getItem(guestKey) || localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
};

const useChatStore = create<ChatStore>((set, get) => ({
    user: initUser(),
    drafts:{},
    activity:{},
    writeDraft:(id,value)=>set(({drafts})=>({
        drafts:{...drafts,[id]:typeof value==="function"?value(drafts[id] || ""):value}
    })),
    remember:(id,last,unread)=>set(({activity})=>({
        activity:{...activity,[id]:{last,unread:unread?(activity[id]?.unread || 0)+1:0}}
    })),
    selectRoom:(type,index)=>set(state=>{
        const id=type==="chat"?state.chatList[index]?.id:state.groupList[index]?._id;
        if(!id || (state.selectedChatType===type && state.selectedChat===index))return state;
        return {selectedChatType:type,selectedChat:index,messages:[],
            activity:{...state.activity,[id]:{...state.activity[id],unread:0}}};
    }),
    selectedChat: -1,
    setSelectedChat: (selectedChat) => set(() => ({ selectedChat })),
    messages: [],
    chatList: [],
    addMessage: (newMessage) =>
        set((state) => ({
            messages: [...state.messages, newMessage],
        })),
    addChat: (chat) =>
        set((state) => ({ chatList: [...state.chatList, chat] })),
    setMessages: (messages) => set(() => ({ messages })),
    setUser: (user: User | null) => {
        const current = get().user;
        if (user && current?.guest && current.id === user.id) user = {...user, guest:true};
        const guest = (user || current)?.guest;
        const storage = isSimulator || guest ? sessionStorage : localStorage;
        const key = isSimulator ? simulatorKey : guest ? guestKey : "user";
        if (user) storage.setItem(key, JSON.stringify(user));
        else storage.removeItem(key);
        set(() => user ? { user } : { user:null, activity:{}, drafts:{}, selectedChat:-1, messages:[], chatList:[], groupList:[], onlineUsers:[] });
    },
    setChatList: (chatList) => set(() => ({ chatList })),
    removeChat: (chatId: string) =>
        set((state) => ({
            chatList: state.chatList.filter((chat) => chat.id !== chatId),
        })),
    addLike: (messageId, name) =>
        set((state) => ({
            messages: state.messages.map((message) =>
                message._id === messageId
                    ? { ...message, like: [...message.like, name] }
                    : message
            ),
        })),
    editMessage: (id, text) => set(state=>({
        activity:updatePreview(state.activity,id,{message:text}),
        messages: state.messages.map(m => m._id === id && !m.isDeleted
            ? {...m, message: text, isEdited: true} : m),
    })),
    deleteMessage: (messageId) =>
        set((state) => ({
            activity:updatePreview(state.activity,messageId,{isDeleted:true,message:""}),
            messages: state.messages.map((message) =>
                message._id === messageId
                    ? { ...message, isDeleted: true, message: '' }
                    : message
            ),
        })),
    onlineUsers: [],
    setOnlineUsers: (users) => set(() => ({ onlineUsers: users })),
    groupList: [],
    setGroupList: (groupList) => set(() => ({ groupList })),
    addGroup: (group) => set((state) => ({ groupList: [...state.groupList, group] })),
    selectedChatType: "chat",
    setSelectedChatType: (type) => set(() => ({ selectedChatType: type })),
    isInviteOpen: false,
    setInviteOpen: (isInviteOpen) => set(() => ({ isInviteOpen })),
    isChatListOpen: true,
    setChatListOpen: (isChatListOpen) => set(() => ({ isChatListOpen })),
}));

export default useChatStore;
