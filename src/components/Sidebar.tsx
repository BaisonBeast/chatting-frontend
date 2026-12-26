import Daybreak from "./Daybreak";
import Games from "./Games";
import {usePartner} from "@/hooks/usePartner";
import { Brand, ThemeSwitch } from "./Atmosphere";
import { CiSearch } from "react-icons/ci";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { useState, useEffect } from "react";
import axios from "@/services/api";
import useChatStore from "../store/useStore";
import { io, Socket } from "socket.io-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { HashLoader } from "react-spinners";
import { PopoverClose } from "@radix-ui/react-popover";
import InviteList from "./InviteList";
import ChatList from "./ChatList";
import GroupList from "./GroupList";
import { LogOut, MoreVertical, Settings, UserPlus, Users, Monitor } from "lucide-react";
import UpdateUser from "./UpdateUser";
import CreateGroupModal from "./CreateGroupModal";
import { API_ROUTES } from "@/utils/ApiRoutes";

const API_URL = import.meta.env.VITE_API_URL;



const Sidebar = () => {
    const { addChat, setUser, user, isInviteOpen, setInviteOpen } = useChatStore();

    const [unreadOnly,setUnreadOnly] = useState(false);
    const [searchTerm, setSearchTerm] = useState<string>("");
    const [inviteEmail, setInviteEmail] = useState("");
    const [loading, setLoading] = useState<boolean>(false);
    const [updateProfileOpen, setUpdateProfileOpen] = useState(false);
    const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);

    const { toast } = useToast();



    const handleInvite = async () => {
        if (inviteEmail === "") {
            toast({ title: "Enter an email address to send an invite." });
            return;
        }
        if (inviteEmail === user?.email) {
            toast({ title: "Self invitation is not allowed" });
            return;
        }
        try {
            setLoading(true);
            const resp = await axios.post(API_ROUTES.CHAT.INVITE_USER, {
                recipientEmail: inviteEmail,
            });
            toast({
                title: `${resp.data.message}`,
            });
            setInviteEmail("");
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
            setLoading(false);
        }
    };

    const openPartner=usePartner();
    const handleLogout = () => {
        setUser(null);

    };

    function getInitials(name?: string) {
        if (!name) {
            return "";
        }
        const words = name?.trim().split(/\s+/);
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

    return (
        <aside className="rail">
            <header><Brand/><ThemeSwitch/></header>
            {user?.guest && <div className="guest-banner">
                <strong>Guest session</strong>
                <button onClick={openPartner}>Open test partner <Monitor size={15}/></button>
            </div>}
            <div className="rail-tools">
                <h1>Messages</h1>
                <Games compact/>
                        <CreateGroupModal
                            isOpen={isCreateGroupOpen}
                            onClose={() => setIsCreateGroupOpen(false)}
                        />

                        <button
                            onClick={() => setIsCreateGroupOpen(true)}
                            className="hover:bg-gray-100 p-2 rounded-full transition-colors group"
                            title="Create Group"
                        >
                            <Users
                                size={20}
                                className="text-gray-600 group-hover:text-blue-500 transition-colors"
                            />
                        </button>

                        {/* Invite Friend Popover */}
                        <Popover open={isInviteOpen} onOpenChange={setInviteOpen}>
                            <PopoverTrigger title="Invite a friend" className="hover:bg-gray-100 p-2 rounded-full transition-colors group">
                                <UserPlus
                                    size={20}
                                    className="text-gray-600 group-hover:text-blue-500 transition-colors"
                                />
                            </PopoverTrigger>
                            <PopoverContent className="w-80 p-6 bg-white shadow-xl rounded-xl">
                                <div className="space-y-4">
                                    <div className="flex items-center space-x-3">
                                        <UserPlus
                                            className="text-blue-500"
                                            size={30}
                                        />
                                        <h2 className="text-xl font-bold text-gray-800">
                                            Invite a Friend
                                        </h2>
                                    </div>
                                    <Input
                                        placeholder="Enter friend's email"
                                        value={inviteEmail}
                                        onChange={(e) =>
                                            setInviteEmail(e.target.value)
                                        }
                                        className="w-full p-2 border-2 border-gray-200 rounded-md focus:border-blue-500 transition-colors"
                                    />
                                    <PopoverClose asChild>
                                        <Button
                                            onClick={handleInvite}
                                            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
                                        >
                                            {loading ? (
                                                <HashLoader
                                                    size={20}
                                                    color="#ffffff"
                                                />
                                            ) : (
                                                <>
                                                    <UserPlus
                                                        className="mr-2"
                                                        size={20}
                                                    />
                                                    Send Invite
                                                </>
                                            )}
                                        </Button>
                                    </PopoverClose>
                                </div>
                            </PopoverContent>
                        </Popover>


            </div>
            <label className="lookup"><CiSearch size={21}/>
                <input type="search" aria-label="Search conversations" placeholder="Search conversations" value={searchTerm}
                    onChange={e=>setSearchTerm(e.target.value)}/>
            </label>
            <div className="inbox-filter" role="group" aria-label="Conversation filter">
                <button aria-pressed={!unreadOnly} onClick={()=>setUnreadOnly(false)}>All</button>
                <button aria-pressed={unreadOnly} onClick={()=>setUnreadOnly(true)}>Unread</button>
                <Daybreak/>
            </div>
            <div className="directory">
                <ChatList searchTerm={searchTerm} unreadOnly={unreadOnly}/>
                <GroupList searchTerm={searchTerm} unreadOnly={unreadOnly}/>
                <div hidden={unreadOnly}><InviteList/></div>
            </div>

            <footer>
                <button className="profile" onClick={()=>setUpdateProfileOpen(true)}>
                    <Avatar><AvatarImage src={user?.profilePic} alt=""/><AvatarFallback>{getInitials(user?.username)}</AvatarFallback></Avatar>
                    <span className="min-w-0"><strong className="block truncate">{user?.username}</strong><small className="block truncate">{user?.guest?"Edit guest profile":user?.email}</small></span>
                </button>
                <UpdateUser updateProfileOpen={updateProfileOpen} setUpdateProfileOpen={setUpdateProfileOpen}/>
                        {/* More Options Popover */}
                        <Popover>
                            <PopoverTrigger title="Account menu" className="hover:bg-gray-100 p-2 rounded-full transition-colors group">
                                <MoreVertical
                                    size={24}
                                    className="text-gray-600 group-hover:text-blue-500 transition-colors"
                                />
                            </PopoverTrigger>
                            <PopoverContent className="w-56 bg-white shadow-xl rounded-xl">
                                <div className="py-1">
                                    <div
                                        className="
                    flex items-center px-4 py-2 
                    hover:bg-gray-100 cursor-pointer 
                    transition-colors group
                  "
                                        onClick={() => {
                                            setUpdateProfileOpen(true);
                                        }}
                                    >
                                        <Settings
                                            size={20}
                                            className="mr-3 text-gray-500 group-hover:text-blue-500"
                                        />
                                        Settings
                                    </div>
                                    {!user?.email.startsWith("demo_") && <button
                                        className="flex items-center px-4 py-2 hover:bg-gray-100 w-full" onClick={openPartner}>
                                        <Monitor size={20} className="mr-3"/>Simulator
                                    </button>}
                                    <div
                                        className="
                    flex items-center px-4 py-2 
                    hover:bg-gray-100 cursor-pointer 
                    text-red-500
                    transition-colors group
                  "
                                        onClick={handleLogout}
                                    >
                                        <LogOut
                                            size={20}
                                            className="mr-3 group-hover:text-red-600"
                                        />
                                        Logout
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover>

            </footer>
        </aside>
    );
};
export default Sidebar;
