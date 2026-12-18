import React, { useState } from "react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { PopoverClose } from "@radix-ui/react-popover";
import {
    MoreVertical,
    Edit2,
    Trash2,
    ThumbsUp,
    AlertTriangle,
    FileIcon,
    Download,
    Video as VideoIcon,
    Image as ImageIcon
} from "lucide-react";
import ConfirmationDialog from "./ConfirmationDialog";
import moment from "moment";
import axios from "@/services/api";

import { useToast } from "@/hooks/use-toast";
import useChatStore from "@/store/useStore";
import { Message } from "@/interfaces/message.interface";



interface SingleMessageProps {
    message: Message;
    id: number;
}

const SingleMessage: React.FC<SingleMessageProps> = ({ message, id }) => {
    const { toast } = useToast();

    const { user, chatList, selectedChat, editMessage } =
        useChatStore();
    const [isHovered, setIsHovered] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Calculate days ago
    const calculateDaysAgo = (isoDate: string) => {
        const pastDate = new Date(isoDate);
        const currentDate = new Date();
        const differenceInMs = currentDate.getTime() - pastDate.getTime();
        return Math.floor(differenceInMs / (24 * 60 * 60 * 1000));
    };

    const day = calculateDaysAgo(message.updatedAt);

    // Determine message styling based on sender
    const isOwnMessage = message.senderEmail === user?.email;
    const messageStyles = isOwnMessage
        ? "bg-blue-50 border-blue-200 text-blue-900 self-end rounded-bl-2xl"
        : "bg-green-50 border-green-200 text-green-900 self-start rounded-br-2xl";

    // Handle message delete
    const handleDeleteMessage = () => {
        setShowDeleteConfirm(true);
    };

    const confirmDeleteMessage = async () => {
        try {
            setIsDeleting(true);
            await axios.delete(`/api/messages/delete/${message._id}`, {
                data: {
                    loggedUserEmail: user?.email,
                    otherSideUserEmail:
                        chatList[selectedChat]?.participant.email,
                },
            });
            setShowDeleteConfirm(false);
            toast({
                title: "Message Deleted",
                description: "Your message has been successfully deleted.",
                variant: "default",
            });
        } catch (error) {
            toast({
                title: "Error Deleting Message",
                description:
                    "Failed to delete message. Please try again later.",
                variant: "destructive",
            });
        } finally {
            setIsDeleting(false);
        }
    };

    // Handle like message
    const handleLike = async () => {
        try {
            await axios.post(`/api/messages/likeMessage`, {
                messageId: message._id,
                likeGivenUserEmail: user?.email,
                otherSideUserEmail: chatList[selectedChat]?.participant.email,
            });
            toast({
                title: "Message Liked",
                description: "You've liked this message.",
            });
        } catch (err: any) {
            toast({
                title: "Like Failed",
                description: err.response?.data?.message || "Please try again.",
                variant: "destructive",
            });
        }
    };

    const [draft, setDraft] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    async function saveEdit() {
        if (!draft?.trim() || saving) return;
        setSaving(true);
        try {
            const {data} = await axios.put("/api/messages/update/"+message._id,{
                messageId:message._id, newMessage:draft.trim(),
                otherSideUserEmail:chatList[selectedChat]?.participant.email,
            });
            editMessage(message._id, data.data.message);
            setDraft(null);
        } catch {
            toast({title:"Could not save edit",description:"Please try again.",variant:"destructive"});
        } finally { setSaving(false); }
    }

    // Render timestamp
    const renderTimestamp = () => {
        const timeFormat = `${day === 0
            ? "Today at"
            : day === 1
                ? "Yesterday at"
                : `${day} days ago at`
            } ${moment(message.updatedAt).format("LT")}`;

        return (
            <span className="text-xs text-gray-500 mt-1 block text-right">
                {message.isEdited && !message.isDeleted && "Edited · "}{timeFormat}
            </span>
        );
    };

    return (
        <div
            key={id}
            className={`
        relative max-w-md w-full mx-4 my-3 p-4 
        border-2 ${messageStyles}
        transition-all duration-300 ease-in-out
        shadow-md hover:shadow-lg 
        group
      `}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Message Content */}
            <div className="relative">
                {message.isDeleted ? (
                    <div className="flex items-center text-red-500">
                        <AlertTriangle className="mr-2" size={20} />
                        <span className="italic">Message Deleted</span>
                    </div>
                ) : (
                    <>
                        {message.messageType === "image" ? (
                            <img
                                src={message.message}
                                alt="Attachment"
                                className="rounded-lg max-w-full h-auto cursor-pointer"
                                onClick={() => window.open(message.message, "_blank")}
                            />
                        ) : message.messageType === "video" ? (
                            <div className="max-w-[300px]">
                                <video controls className="rounded-lg w-full h-auto">
                                    <source src={message.message} />
                                    Your browser does not support the video tag.
                                </video>
                            </div>
                        ) : message.messageType === "file" ? (
                            <div className="flex items-center space-x-3 bg-white/50 p-3 rounded-lg min-w-[200px] border border-gray-200">
                                <FileIcon size={30} className="text-blue-500" />
                                <div className="flex-1 overflow-hidden">
                                    <p className="text-sm font-medium truncate w-full">{message.fileName || "Attachment"}</p>
                                    <a
                                        href={message.message}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        download
                                        className="text-xs text-blue-600 hover:text-blue-800 flex items-center mt-1 font-semibold"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <Download size={12} className="mr-1" /> Download
                                    </a>
                                </div>
                            </div>
                        ) : (
                            draft === null ? <p className="text-base font-medium break-words whitespace-pre-wrap">{message.message}</p> :
                            <form onSubmit={e=>{e.preventDefault();saveEdit();}}>
                                <textarea aria-label="Edit message" autoFocus value={draft} maxLength={16000}
                                    className="w-full rounded border p-2" onChange={e=>setDraft(e.target.value)}
                                    onKeyDown={e=>{if(e.key==="Escape" && !saving) setDraft(null);}} />
                                <div className="flex justify-end gap-3">
                                    <button type="button" disabled={saving} onClick={()=>setDraft(null)}>Cancel</button>
                                    <button className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50"
                                        disabled={saving || !draft.trim() || draft.trim()===message.message}>Save edit</button>
                                </div>
                            </form>
                        )}
                    </>
                )}

                {/* Timestamp */}
                {renderTimestamp()}

                {/* Like Counter */}
                {!message.isDeleted && message.like.length > 0 && (
                    <div className="absolute bottom-[-15px] right-[-10px] flex items-center text-blue-600">
                        <ThumbsUp size={16} className="mr-1" />
                        <span className="text-xs">{message.like.length}</span>
                    </div>
                )}
            </div>

            {/* Action Menu */}
            {!message.isDeleted && (
                <Popover>
                    <PopoverTrigger asChild
                        className={`
              absolute top-2 transition-opacity duration-300
              ${isHovered ? "opacity-100" : "opacity-0"}
              ${isOwnMessage ? "left-[-40px]" : "right-[-40px]"}
            `}
                    >
                        <button aria-label="Message actions" className="hover:bg-gray-100 p-2 rounded-full">
                            <MoreVertical size={20} className="text-gray-600" />
                        </button>
                    </PopoverTrigger>

                    <PopoverContent
                        className={`
              w-56 bg-white border shadow-lg rounded-lg
              ${isOwnMessage ? "left-[-60px]" : "right-[-60px]"}
            `}
                    >
                        <div className="py-1">
                            {isOwnMessage && message.messageType==="text" && <PopoverClose
                                onClick={()=>setDraft(message.message)} className="w-full px-4 py-2 hover:bg-gray-100 flex items-center">
                                <Edit2 size={16} className="mr-2 text-blue-500"/>Edit Message
                            </PopoverClose>}
                            {isOwnMessage && <PopoverClose onClick={handleDeleteMessage}
                                className="w-full px-4 py-2 hover:bg-gray-100 flex items-center text-red-500">
                                <Trash2 size={16} className="mr-2"/>Delete Message
                            </PopoverClose>}
                            <PopoverClose onClick={handleLike} className="w-full px-4 py-2 hover:bg-gray-100 flex items-center">
                                <ThumbsUp size={16} className="mr-2 text-blue-500"/>Like Message
                            </PopoverClose>
                        </div>
                    </PopoverContent>
                </Popover>
            )}

            <ConfirmationDialog
                isOpen={showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(false)}
                onConfirm={confirmDeleteMessage}
                title="Delete Message?"
                description="Are you sure you want to delete this message?"
                confirmText="Delete"
                variant="destructive"
                isLoading={isDeleting}
            />
        </div>
    );
};

export default SingleMessage;
