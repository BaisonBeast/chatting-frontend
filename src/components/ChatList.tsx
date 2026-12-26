import {usePins} from "@/hooks/useLocalList";
import {DirectoryContent,useDirectory} from "./Loading";
import ThreadRow from "./ThreadRow";
import React, { useEffect, useCallback } from "react";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";
import useChatStore from "@/store/useStore";
import { useToast } from "@/hooks/use-toast";
import { IoIosArrowDown } from "react-icons/io";
import { SingleChat } from "@/interfaces/chat.interface";
import { useSocket } from "@/context/SocketContext";
import { API_ROUTES } from "@/utils/ApiRoutes";


interface ChatListProps {
    searchTerm: string;
    unreadOnly:boolean;
}

const ChatList: React.FC<ChatListProps> = ({ searchTerm, unreadOnly }) => {
    const {
        user,
        onlineUsers, activity,
        chatList,
        setChatList,
        addChat,
        isChatListOpen,
        setChatListOpen,
    } = useChatStore();
    const { toast } = useToast();
    const { socket } = useSocket();

    const receive = useCallback((items:any[])=>{
        if(user?.email) setChatList(getOtherParticipants(items,user.email));
    },[setChatList,user?.email]);
    const {pins,toggle} = usePins("chat");
    const request = useDirectory(API_ROUTES.CHAT.GET_ALL_CHATS,receive,user?.email);

    useEffect(() => {
        if (!socket) return;

        socket.on("createChat", (data) => {
            const otherParticipant =
                data.newChat.participants[0].email.toLowerCase() === user?.email.toLowerCase()
                    ? data.newChat.participants[1]
                    : data.newChat.participants[0];

            const newChatExtract: SingleChat = {
                id: data.newChat._id,
                createdAt: data.newChat.createdAt,
                updatedAt: data.newChat.updatedAt,
                participant: {
                    username: otherParticipant.username,
                    profilePic: otherParticipant.profilePic,
                    email: otherParticipant.email,
                },
            };

            addChat(newChatExtract);
            setChatListOpen(true);
            toast({
                title: "Chat Added",
                description: `${data.message}`,
            });
        });

        return () => {
            socket.off("createChat");
        };
    }, [socket, user]);

    const filteredChats = chatList.filter((chat) =>
        (!unreadOnly || activity[chat.id]?.unread) && (chat.participant.username+" "+chat.participant.email)
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
    );

    function getOtherParticipants(
        chatArray: any[],
        userEmail: string
    ): SingleChat[] {
        return chatArray?.map((chat) => {
            const otherParticipant =
                chat.participants[0].email.toLowerCase() === userEmail.toLowerCase()
                    ? chat.participants[1]
                    : chat.participants[0];
            return {
                id: chat._id,
                createdAt: chat.createdAt,
                updatedAt: chat.updatedAt,
                participant: {
                    username: otherParticipant.username,
                    profilePic: otherParticipant.profilePic,
                    email: otherParticipant.email,
                },
            };
        });
    }

    filteredChats.sort((a,b)=>Number(pins.has(b.id))-Number(pins.has(a.id)));
    return <Collapsible open={unreadOnly || !!searchTerm || isChatListOpen} onOpenChange={setChatListOpen}>
        <CollapsibleTrigger className="section-title">Chats {request.state==="ready" && <span>{filteredChats.length}</span>}<IoIosArrowDown/></CollapsibleTrigger>
        <CollapsibleContent>
            <DirectoryContent {...request} label="chats" rows={4}>
            {filteredChats.map(chat=><ThreadRow pinned={pins.has(chat.id)} togglePin={toggle} key={chat.id} id={chat.id} index={chatList.indexOf(chat)}
                title={chat.participant.username} photo={chat.participant.profilePic} online={onlineUsers.includes(chat.participant.email)}/>)}
            {!filteredChats.length && <p className="no-results">{searchTerm?"No matching chats":unreadOnly?"No unread chats":"No conversations yet"}</p>}
            </DirectoryContent>
        </CollapsibleContent>
    </Collapsible>;
};
export default ChatList;
