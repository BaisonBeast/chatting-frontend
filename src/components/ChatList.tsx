import ThreadRow from "./ThreadRow";
import React, { useEffect, useState } from "react";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";
import useChatStore from "@/store/useStore";
import axios from "@/services/api";
import { useToast } from "@/hooks/use-toast";
import { IoIosArrowDown } from "react-icons/io";
import { SingleChat } from "@/interfaces/chat.interface";
import { useSocket } from "@/context/SocketContext";
import { API_ROUTES } from "@/utils/ApiRoutes";


interface ChatListProps {
    searchTerm: string;
}

const ChatList: React.FC<ChatListProps> = ({ searchTerm }) => {
    const {
        user,
        onlineUsers,
        chatList,
        setChatList,
        addChat,
        isChatListOpen,
        setChatListOpen,
    } = useChatStore();
    const { toast } = useToast();
    const { socket } = useSocket();

    // Removed local chatIsOpen state

    useEffect(() => {
        fetchAllChatList();
    }, []);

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
        (chat.participant.username+" "+chat.participant.email)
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

    const fetchAllChatList = async () => {
        try {
            const resp = await axios.get(API_ROUTES.CHAT.GET_ALL_CHATS, {
                params: {
                    email: user?.email,
                },
            });
            const result = getOtherParticipants(
                resp.data.data,
                user?.email as string
            );

            setChatList(result);
        } catch (err) {
            toast({
                title: "Something went wrong",
                description: "Please try again after some time...",
            });
        }
    };

    return <Collapsible open={!!searchTerm || isChatListOpen} onOpenChange={setChatListOpen}>
        <CollapsibleTrigger className="section-title">Chats <span>{filteredChats.length}</span><IoIosArrowDown/></CollapsibleTrigger>
        <CollapsibleContent>
            {filteredChats.map(chat=><ThreadRow key={chat.id} id={chat.id} index={chatList.indexOf(chat)}
                title={chat.participant.username} photo={chat.participant.profilePic} online={onlineUsers.includes(chat.participant.email)}/>)}
            {!filteredChats.length && <p className="no-results">{searchTerm?"No matching chats":"No conversations yet"}</p>}
        </CollapsibleContent>
    </Collapsible>;
};
export default ChatList;
