import StickerPicker from "./StickerPicker";
import {ArrowDown} from "lucide-react";
import {ThreadSkeleton} from "./Loading";
import ChatTools, {appendIdea} from "./ChatTools";
import { Fragment } from "react";
import moment from "moment";
import type { Message } from "@/interfaces/message.interface";
import { usePartner } from "@/hooks/usePartner";
import "../css/ChatArea.css";
import { BsThreeDotsVertical } from "react-icons/bs";
import { IoIosAttach } from "react-icons/io";
import { MdOutlineEmojiEmotions } from "react-icons/md";
import { CiMicrophoneOn, CiMicrophoneOff } from "react-icons/ci";
import { useEffect, useRef, useState } from "react";
import axios from "@/services/api";
import useChatStore from "../store/useStore";
import EmojiPicker, { EmojiClickData } from "emoji-picker-react";
import { AiOutlineClose } from "react-icons/ai";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { useSocket } from "@/context/SocketContext";
import { useToast } from "@/hooks/use-toast";
import { PopoverClose } from "@radix-ui/react-popover";
import SingleMessage from "./SingleMessage";
import BlankChatArea from "./BlankChatArea";
import useSpeechToText from "react-hook-speech-to-text";
import { backgroundColors } from "./UpdateUser";
import { Mountain,Smile,Mic,MicOff,ArrowLeft,ArrowUp, FileVideo, MoreVertical, Paperclip, Trash2, Video, File, Image } from "lucide-react";
import { API_ROUTES } from "@/utils/ApiRoutes";
import VideoCall, {type Call, type Signal} from "./VideoCall";
import ConfirmationDialog from "./ConfirmationDialog";



const ChatArea = () => {
    const {
        removeChat,
        addMessage,
        setMessages,
        user,
        selectedChat,
        chatList,
        groupList,
        selectedChatType,
        messages,
        setSelectedChat,
        onlineUsers
    } = useChatStore();
    const [showCrossIcon, setShowCrossIcon] = useState(false);
    const chatId:string=(selectedChatType==="chat"?chatList[selectedChat]?.id:groupList[selectedChat]?._id) || "";
    const {drafts,writeDraft,remember}=useChatStore();
    const starKey = "chizzel-stars:"+user?.email;
    const storage = user?.guest ? sessionStorage : localStorage;
    const [stars,setStars] = useState<Set<string>>(()=> {
        try { return new Set(JSON.parse(storage.getItem(starKey) || "[]")) }
        catch { return new Set<string>() }
    });
    function toggleStar(id:string) {
        const next = new Set(stars);
        if(next.has(id)) next.delete(id);
        else next.add(id);
        setStars(next);
        try { storage.setItem(starKey,JSON.stringify([...next])) }
        catch { toast({title:"Stars will only last until you leave this page."}) }
    }
    const newMessage=drafts[chatId] || "";
    const setNewMessage=(value:string|((old:string)=>string))=>writeDraft(chatId,value);
    const [wallpaper,setWallpaper]=useState(()=>localStorage.getItem("chizzel-wallpaper")!=="off");
    const [loaded,setLoaded]=useState("");
    const [failed,setFailed]=useState(false);
    const [retry,setRetry]=useState(0);
    const openPartner=usePartner();
    const isPartner=user?.guest && selectedChatType==="chat" && chatList[selectedChat]?.participant.email==="demo_"+user.email;
    const connectedPartner=isPartner && onlineUsers.includes("demo_"+user?.email);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const [suggestionsToShow, setSuggestionsToShow] = useState<string[]>([]);
    const { isRecording, results, startSpeechToText, stopSpeechToText } =
        useSpeechToText({
            continuous: true,
        });
    const { toast } = useToast();
    const { socket } = useSocket();
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [fileType, setFileType] = useState<"image" | "video" | "file">("file");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Video Call State
    const [call,setCall] = useState<Call | null>(null);
    useEffect(()=>{
        if (!socket) return;
        const ring=({kind,from,name,id}:Signal)=>{
            if (kind!=="ring") return;
            if (call) {
                if (call.id!==id) socket.emit("rtc",{to:from,kind:"busy",id});
                return;
            }
            setCall({peer:from,name,id,incoming:true});
        };
        const edited=({messageId,newMessage}:{messageId:string;newMessage:string})=>
            useChatStore.getState().editMessage(messageId,newMessage);
        const deleted=({messageId}:{messageId:string})=>useChatStore.getState().deleteMessage(messageId);
        const liked=({messageId,email}:{messageId:string;email:string})=>useChatStore.getState().addLike(messageId,email);
        socket.on("rtc",ring);
        socket.on("Message Edited",edited);
        socket.on("deleteMessage",deleted);
        socket.on("likemessage",liked);
        return ()=>{
            socket.off("rtc",ring);
            socket.off("Message Edited",edited);
            socket.off("deleteMessage",deleted);
            socket.off("likemessage",liked);
        };
    },[socket,call]);

    const following = useRef(true);
    const [away,setAway] = useState(false);
    const [pending,setPending] = useState(0);
    function trackPosition(){
        const list=containerRef.current;
        if(!list) return;
        following.current = list.scrollHeight-list.scrollTop-list.clientHeight < 48;
        setAway(!following.current);
        if(following.current) setPending(0);
    }
    function jumpToLatest(){
        const list=containerRef.current;
        if(list) list.scrollTop=list.scrollHeight;
        following.current=true;
        setAway(false);
        setPending(0);
    }
    const newest = messages.at(-1);
    useEffect(()=>{
        if(chatId && loaded===chatId && following.current) jumpToLatest();
    },[newest?._id,chatId,loaded]);

    useEffect(()=>{
        following.current=true;
        setPending(0);
        setAway(false);
        setShowEmojiPicker(false);
        setShowCrossIcon(false);
        setShowDeleteConfirm(false);
        setSelectedFile(null);
        setSuggestionsToShow([]);
        setFailed(false);
        setLoaded("");
        setMessages([]);
        if (!chatId) return;
        const controller=new AbortController();
        axios.get(API_ROUTES.MESSAGES.ALL_MESSAGES+"/"+chatId,{signal:controller.signal})
            .then(({data})=>{
                if(controller.signal.aborted)return;
                const history:Message[]=data.data;
                // Events can arrive while the history request is in flight.
                const known=new Set(history.map(m=>m._id));
                const incoming=useChatStore.getState().messages.filter(m=>!known.has(m._id));
                const list=[...history,...incoming];
                setMessages(list);
                remember(chatId,list.at(-1),false);
                setLoaded(chatId);
            }).catch(()=>{if(!controller.signal.aborted)setFailed(true)});
        return ()=>controller.abort();
    },[chatId,retry]);

    useEffect(() => {
        if (!socket) return;
        const receive=({chatId:id,message}:{chatId:string;message:Message})=>{
            remember(id,message,id!==chatId && message.senderEmail!==user?.email);
            if(id===chatId && !useChatStore.getState().messages.some(m=>m._id===message._id)){
                if(message.senderEmail===user?.email) following.current=true;
                else if(!following.current) setPending(count=>count+1);
                addMessage(message);
            }
        };
        const remove=(data:{message:string;chatId:string})=>{
            toast({title:"Chat removed",description:data.message});
            const state=useChatStore.getState();
            const index=state.chatList.findIndex(item=>item.id===data.chatId);
            removeChat(data.chatId);
            if(state.selectedChatType==="chat" && index>=0){
                if(data.chatId===chatId)setSelectedChat(-1);
                else if(index<state.selectedChat)setSelectedChat(state.selectedChat-1);
            }
        };
        socket.on("newMessage",receive);
        socket.on("removeChat",remove);
        return ()=>{
            socket.off("newMessage",receive);
            socket.off("removeChat",remove);
        };
    }, [socket, chatId]);

    const handleSendMessage = async (
        e?: React.KeyboardEvent<HTMLTextAreaElement>
    ) => {
        if ((!e || (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing)) && selectedChat !== -1) {
            e?.preventDefault();
            if (chatId && newMessage?.trim()) {
                const messageData = {
                    message: newMessage,
                    loggedInUser: user?.email,
                    otherSideUser: selectedChatType === "chat" ? chatList[selectedChat].participant.email : "",
                    messageType: "text",
                };
                try {
                    setNewMessage("");
                    const res = await axios.post(
                        `${API_ROUTES.MESSAGES.NEW_MESSAGE}/${chatId}`,
                        messageData
                    );
                } catch (err: any) {
                    setNewMessage(current=>current ? newMessage+"\n"+current : newMessage);
                    if (err.response && err.response.data) {
                        const { message } = err.response.data;

                        toast({
                            title: "Please try again",
                            description: `${message}`,
                        });
                    } else {
                        toast({
                            title: "Something went wrong",
                            description: "Please try again after some time...",
                        });
                    }
                    console.error(err);
                }
            }
        }
    };

    const last = loaded===chatId ? messages[messages.length-1] : undefined;
    useEffect(() => {
        setSuggestionsToShow([]);
        const draft = newMessage.trim();
        const textContent = draft || (last?.messageType==="text" && !last.isDeleted && last.senderEmail!==user?.email ? last.message : "");
        if (!textContent || selectedChat<0) return;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const route = draft ? API_ROUTES.CHAT.CHAT_SUGGESTION : API_ROUTES.CHAT.REPLY_SUGGESTION;
                const {data} = await axios.post(route,{textContent:textContent.slice(-400)},{signal:controller.signal});
                if (!controller.signal.aborted) setSuggestionsToShow(data.split(",").map((s:string)=>s.trim()));
            } catch {
                if (!controller.signal.aborted) setSuggestionsToShow([]);
            }
        }, draft ? 1500 : 350);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [newMessage, last?.message, last?.senderEmail, last?.messageType, last?.isDeleted, selectedChat, chatId, user?.email]);

    const handleFileSelect = (type: "image" | "video" | "file") => {
        setFileType(type);
        if (fileInputRef.current) {
            // Set accept attribute based on type
            switch (type) {
                case "image":
                    fileInputRef.current.accept = "image/jpeg,image/png,image/webp,image/gif";
                    break;
                case "video":
                    fileInputRef.current.accept = "video/mp4,video/webm";
                    break;
                default:
                    fileInputRef.current.accept = ".txt,.pdf,text/plain,application/pdf";
                    break;
            }
            fileInputRef.current.click();
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 3 * 1024 * 1024) {
            toast({
                title: "File too large",
                description: "File size must be less than 3MB",
                variant: "destructive",
            });
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        setSelectedFile(file);

        // Create preview URL if image or video
        if (file.type.startsWith("image/") || file.type.startsWith("video/")) {
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
        } else {
            setPreviewUrl(null);
        }
    };

    const handleCancelUpload = () => {
        setSelectedFile(null);
        setPreviewUrl(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const uploadAttachment = async (file:File,type:string) => {
        const formData = new FormData();
        formData.append("messageFile",file);
        formData.append("message",file.name);
        formData.append("loggedInUser", user?.email || "");
        formData.append("otherSideUser", selectedChatType === "chat" ? chatList[selectedChat].participant.email : "");
        formData.append("messageType",type);
        await axios.post(API_ROUTES.MESSAGES.NEW_MESSAGE+"/"+chatId,formData);
    };

    const handleSendFile = async () => {
        if (!selectedFile) return;
        setIsUploading(true);
        try {
            await uploadAttachment(selectedFile,fileType);
            handleCancelUpload(); // Reset state on success
        } catch (err: any) {
            toast({
                title: "Upload failed",
                description: err.response?.data?.message || "Please try again.",
                variant: "destructive",
            });
            console.error(err);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDeleteChat = () => {
        if (selectedChatType !== "chat") return;
        setShowDeleteConfirm(true);
    };

    const confirmDeleteChat = async () => {
        try {
            setIsDeleting(true);
            const res = await axios.delete(
                `${API_ROUTES.CHAT.DELETE_CHAT}/${chatId}`,
                {
                    data: {
                        loggedUserEmail: user?.email,
                        otherSideUserEmail:
                            chatList[selectedChat].participant.email,
                    },
                }
            );
            setShowDeleteConfirm(false); // Close dialog on success
        } catch (err: any) {
            if (err.response && err.response.data) {
                const { message } = err.response.data;

                toast({
                    title: "Please try again",
                    description: `${message}`,
                });
            } else {
                toast({
                    title: "Something went wrong",
                    description: "Please try again after some time...",
                });
            }
            console.error(err);
        } finally {
            setIsDeleting(false);
        }
    };

    const onEmojiClick = (emojidata: EmojiClickData) => {
        setNewMessage((prevMessage) => prevMessage + emojidata.emoji);
    };

    function getInitials(name: string) {
        const words = name.trim().split(/\s+/);
        if (words.length === 1) {
            return words[0].charAt(0).toUpperCase();
        }
        if (words.length > 2) {
            return (
                words[0].charAt(0).toUpperCase() +
                words[1].charAt(0).toUpperCase()
            );
        }
        return (
            words[0].charAt(0).toUpperCase() + words[1].charAt(0).toUpperCase()
        );
    }

    useEffect(() => {
        if (!isRecording && results.length > 0) {
            const transcripts = results.map((result) => result).join(" ");

            setNewMessage((prev) => prev + " " + transcripts);

            results.splice(0, results.length);
            inputRef?.current?.focus();
        }
    }, [results, isRecording]);

    const handleStopSpeech = () => {
        stopSpeechToText();
    };

    return (
        <div className="conversation" data-active={selectedChat!==-1} data-scene={wallpaper && !!chatId}>
            {call && <VideoCall call={call} onEnd={()=>setCall(null)} />}
            {selectedChat!==-1 && <nav className="chat-head">
                <div className="flex items-center gap-3 min-w-0">
                    <button className="back" aria-label="Back to messages" onClick={()=>{setSelectedChat(-1);setMessages([])}}><ArrowLeft size={20}/></button>
                    <div className="min-w-0"><div className="flex items-center gap-3 min-w-0">
                            <Avatar className="w-10 h-10">
                                <AvatarImage
                                    src={
                                        selectedChat !== -1
                                            ? selectedChatType === "chat"
                                                ? chatList[selectedChat]?.participant?.profilePic
                                                : groupList[selectedChat]?.groupIcon
                                            : "https://github.com/shadcn.png"
                                    }
                                    alt="Chat participant avatar"
                                    className="object-cover"
                                />
                                <AvatarFallback className="bg-emerald-50 text-emerald-700 font-bold">
                                    {selectedChat !== -1
                                        ? selectedChatType === "chat"
                                            ? getInitials(chatList[selectedChat]?.participant?.username)
                                            : getInitials(groupList[selectedChat]?.groupName)
                                        : "CN"}
                                </AvatarFallback>
                            </Avatar>

                            <div className="min-w-0">
                                <h2 className="text-base font-bold truncate">
                                    {selectedChat !== -1
                                        ? selectedChatType === "chat"
                                            ? chatList[selectedChat]?.participant.username
                                            : groupList[selectedChat]?.groupName
                                        : "General Chat"}
                                </h2>
                                <p className="text-xs text-gray-500">
                                    {selectedChat !== -1
                                        ? selectedChatType === "chat"
                                            ? onlineUsers.includes(chatList[selectedChat]?.participant.email) ? "Active now" : "Offline"
                                            : `${groupList[selectedChat]?.participants?.length || 0} members`
                                        : "Default channel"}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-1">
                    <ChatTools key={chatId} messages={loaded===chatId ? messages : []} stars={stars} email={user?.email}
                        insert={idea=>{
                            setNewMessage(old=>appendIdea(old,idea));
                            requestAnimationFrame(()=>inputRef.current?.focus());
                        }}/>
                    <button title="Chat wallpaper" aria-pressed={wallpaper} onClick={()=>{
                        localStorage.setItem("chizzel-wallpaper",wallpaper?"off":"on");
                        setWallpaper(!wallpaper);
                    }}><Mountain size={20}/></button>
                    {selectedChat !== -1 && selectedChatType === "chat" && (
                        <button
                            onClick={() => {
                                const participant=chatList[selectedChat].participant;
                                setCall({id:crypto.randomUUID(),peer:participant.email,name:participant.username,incoming:false});
                            }}
                            className="rounded-full p-2 hover:bg-emerald-50 transition-colors group"
                            title="Video Call"
                        >
                            <Video
                                size={22}
                                className="text-gray-600 group-hover:text-emerald-600 transition-colors"
                            />
                        </button>
                    )}

                    {selectedChatType === "chat" ? (
                        <Popover>
                            <PopoverTrigger title="Chat options" className="rounded-full p-2 hover:bg-gray-100 transition-colors group">
                                <MoreVertical
                                    size={22}
                                    className="text-gray-600 group-hover:text-emerald-600 transition-colors"
                                />
                            </PopoverTrigger>
                            <PopoverContent
                                align="end"
                                className="w-64 bg-white shadow-xl rounded-xl border-none p-2"
                            >
                                <PopoverClose className="w-full">
                                    <div
                                        onClick={handleDeleteChat}
                                        className="flex items-center space-x-3 p-2 rounded-md hover:bg-red-50 cursor-pointer transition-colors group"
                                    >
                                        <Trash2
                                            size={20}
                                            className="text-red-500 group-hover:text-red-600"
                                        />
                                        <span className="text-sm text-red-600 group-hover:text-red-700">
                                            Delete Chat
                                        </span>
                                    </div>
                                </PopoverClose>
                            </PopoverContent>
                        </Popover>
                    ) : null}
                </div>
            </nav>}
            {isPartner && messages.length>0 && !connectedPartner &&
                <button className="partner-link" onClick={openPartner}>Open test partner ↗</button>}
            <div className="history" data-tint={user?.background}
                ref={containerRef} onScroll={trackPosition}
                onLoadCapture={()=>{if(following.current && chatId) jumpToLatest()}}
            >
                {selectedChat !== -1 ? (
                    failed ? <div className="start-thread">Couldn’t load messages<button onClick={()=>setRetry(n=>n+1)}>Retry</button></div> :
                    loaded!==chatId ? <ThreadSkeleton/> :
                    !messages.length ? <div className="start-thread">
                        <h2>{isPartner?"Say hello.":"Start the conversation"}</h2>
                        {isPartner && <p>{connectedPartner?"Your test partner is online. Switch tabs to reply.":"Open a second tab to try both sides of a chat or call."}</p>}
                        {isPartner && !connectedPartner && <button className="open-second" onClick={openPartner}>Open test partner</button>}
                    </div> : messages.map((message, id) => {
                        const date=moment(message.createdAt);
                        const newDay=!id || !date.isSame(messages[id-1].createdAt,"day");
                        return <Fragment key={message._id}>
                            {newDay && <div className="day-label"><time>{date.calendar(null,{sameDay:"[Today]",lastDay:"[Yesterday]",lastWeek:"dddd",sameElse:"D MMM YYYY"})}</time></div>}
                            <SingleMessage message={message} id={id} starred={stars.has(message._id)} toggleStar={toggleStar}/>
                        </Fragment>;
                    })
                ) : (
                    <BlankChatArea />
                )}
            </div>
            {selectedChat !== -1 && (
                <footer className="composer">
                    {away && <button className="jump-latest" onClick={jumpToLatest} aria-live="polite">
                        <ArrowDown size={15}/>{pending ? pending+" new message"+(pending===1?"":"s") : "Latest"}
                    </button>}
                    {/* Attachment Popover */}
                    {selectedChat !== -1 ? (
                        <Popover>
                            <PopoverTrigger title="Attach" className="rounded-full p-2 hover:bg-gray-100 transition-colors group">
                                <Paperclip
                                    size={22}
                                    className="text-gray-600 group-hover:text-emerald-600 transition-colors"
                                />
                            </PopoverTrigger>
                            <PopoverContent
                                align="end"
                                className="w-64 bg-white shadow-xl rounded-xl border-none p-2"
                            >
                                <div>
                                    {[
                                        { icon: Image, label: "Attach Photo", type: "image" as const },
                                        { icon: FileVideo, label: "Attach Video", type: "video" as const },
                                        { icon: File, label: "Attach File", type: "file" as const },
                                    ].map((item, index) => (
                                        <PopoverClose asChild key={index}><button
                                            onClick={() => handleFileSelect(item.type)}
                                            className="w-full flex items-center space-x-3 p-2 rounded-md hover:bg-gray-100 cursor-pointer transition-colors"
                                        >
                                            <item.icon className="w-5 h-5 text-gray-600" />
                                            <span className="text-sm text-gray-700">
                                                {item.label}
                                            </span>
                                        </button></PopoverClose>
                                    ))}
                                </div>
                            </PopoverContent>
                        </Popover>
                    ) : (
                        <div className="rounded-full p-2 opacity-50 cursor-not-allowed">
                            <Paperclip size={22} className="text-gray-400" />
                        </div>
                    )}

                    <button className="icon-tool" aria-label="Emoji" aria-expanded={showEmojiPicker}
                        onClick={()=>{setShowEmojiPicker(!showEmojiPicker);setShowCrossIcon(!showEmojiPicker)}}>
                        <Smile size={20}/>
                    </button>
                    <StickerPicker key={chatId} send={file=>uploadAttachment(file,"image")}
                        onOpen={()=>{setShowEmojiPicker(false);setShowCrossIcon(false)}}/>
                    <div className="emoji-container">
                        {showCrossIcon && (
                            <AiOutlineClose
                                className="z-10 absolute top-0 right-1 cursor-pointer"
                                size={20}
                                onClick={() => {
                                    setShowEmojiPicker(false);
                                    setShowCrossIcon((prev) => !prev);
                                }}
                            />
                        )}
                        {showEmojiPicker && (
                            <EmojiPicker
                                onEmojiClick={(emojidata) => {
                                    onEmojiClick(emojidata);
                                    setShowEmojiPicker((prev) => !prev);
                                    setShowCrossIcon((prev) => !prev);
                                }}
                                height="min(350px, 60dvh)"
                                width="min(320px, 100%)"
                                className="cursor-pointer"
                                skinTonesDisabled
                            />
                        )}
                    </div>
                    {!away && !!suggestionsToShow.length && <div className="suggestions">
                        {suggestionsToShow.map((suggestion,index)=><button key={index} onClick={()=>{
                            setNewMessage(newMessage.trimEnd()+(newMessage.trim()?" ":"")+suggestion);
                            inputRef.current?.focus();
                        }}>{suggestion}</button>)}
                    </div>}
                    <textarea rows={1} placeholder="Write a message…" aria-label="Message" value={newMessage}
                        onChange={e=>setNewMessage(e.target.value)} onKeyDown={handleSendMessage} ref={inputRef} />
                    <button className="icon-tool" aria-label={isRecording?"Stop dictation":"Dictate message"}
                        onClick={isRecording?handleStopSpeech:()=>startSpeechToText()}>
                        {isRecording?<MicOff size={20} color="tomato"/>:<Mic size={20}/>}
                    </button>
                    <button className="send" aria-label="Send message" onClick={()=>handleSendMessage()} disabled={!newMessage.trim()}><ArrowUp size={20}/></button>
                </footer>
            )}

            {/* File Upload Confirmation Modal */}
            <ConfirmationDialog
                isOpen={!!selectedFile}
                onClose={handleCancelUpload}
                onConfirm={handleSendFile}
                title="Send Attachment?"
                confirmText="Send"
                isLoading={isUploading}
            >
                <div className="mb-4 flex justify-center bg-gray-50 rounded-lg p-2 border border-gray-100">
                    {fileType === "image" && previewUrl ? (
                        <img
                            src={previewUrl}
                            alt="Preview"
                            className="max-h-48 rounded-lg object-contain"
                        />
                    ) : fileType === "video" && previewUrl ? (
                        <video
                            src={previewUrl}
                            controls
                            className="max-h-48 rounded-lg w-full"
                        />
                    ) : (
                        <div className="flex flex-col items-center py-8 px-4 text-gray-500">
                            <File size={48} className="text-blue-500 mb-2" />
                            <span className="text-sm font-medium text-center break-all">
                                {selectedFile?.name}
                            </span>
                            <span className="text-xs text-gray-400 mt-1">
                                {(selectedFile ? selectedFile.size / 1024 / 1024 : 0).toFixed(2)}{" "}
                                MB
                            </span>
                        </div>
                    )}
                </div>
            </ConfirmationDialog>

            {/* Delete Chat Confirmation Modal */}
            <ConfirmationDialog
                isOpen={showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(false)}
                onConfirm={confirmDeleteChat}
                title="Delete Chat?"
                description="Are you sure you want to delete this chat? This action cannot be undone."
                confirmText="Delete"
                variant="destructive"
                isLoading={isDeleting}
            />

            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileChange}
            />
        </div>
    );
};

export default ChatArea;
