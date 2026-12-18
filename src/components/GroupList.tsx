import ThreadRow from "./ThreadRow";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useState, useEffect } from "react";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import useChatStore from "@/store/useStore";
import axios from "@/services/api";
import { API_ROUTES } from "@/utils/ApiRoutes";
import { useSocket } from "@/context/SocketContext";
import { useToast } from "@/hooks/use-toast";

const GroupList = ({searchTerm}:{searchTerm:string}) => {
    const { groupList, setGroupList } = useChatStore();
    const [groupIsOpen, setGroupIsOpen] = useState(true);

    const { toast } = useToast();
    const { socket } = useSocket();

    useEffect(() => {
        const fetchGroups = async () => {
            try {
                const { data } = await axios.get(API_ROUTES.GROUP.GET_ALL);
                if (data.status === "SUCCESS") {
                    setGroupList(data.data);
                }
            } catch (error) {
                console.error("Failed to fetch groups", error);
            }
        };
        fetchGroups();
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on("createGroup", (data) => {
            setGroupList([...groupList, data.newChat]);
            toast({
                title: "New Group",
                description: data.message,
            });
        });

        return () => {
            socket.off("createGroup");
        }
    }, [socket, groupList]);

    const matches=groupList.filter(g=>g.groupName.toLowerCase().includes(searchTerm.toLowerCase()));
    return <Collapsible open={!!searchTerm || groupIsOpen} onOpenChange={setGroupIsOpen}>
        <CollapsibleTrigger className="section-title">Groups <span>{matches.length}</span><IoIosArrowDown/></CollapsibleTrigger>
        <CollapsibleContent>
            {matches.map(group=><ThreadRow key={group._id} id={group._id} index={groupList.indexOf(group)}
                title={group.groupName} photo={group.groupIcon} members={group.participants.length}/>)}
            {!matches.length && <p className="no-results">{searchTerm?"No matching groups":"No groups yet"}</p>}
        </CollapsibleContent>
    </Collapsible>;
};
export default GroupList;
