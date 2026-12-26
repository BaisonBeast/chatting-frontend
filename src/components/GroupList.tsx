import {usePins} from "@/hooks/useLocalList";
import {DirectoryContent,useDirectory} from "./Loading";
import ThreadRow from "./ThreadRow";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useState, useEffect } from "react";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import useChatStore from "@/store/useStore";
import { API_ROUTES } from "@/utils/ApiRoutes";
import { useSocket } from "@/context/SocketContext";
import { useToast } from "@/hooks/use-toast";

const GroupList = ({searchTerm,unreadOnly}:{searchTerm:string;unreadOnly:boolean}) => {
    const { groupList, setGroupList, activity } = useChatStore();
    const [groupIsOpen, setGroupIsOpen] = useState(true);

    const { toast } = useToast();
    const { socket } = useSocket();

    const {pins,toggle} = usePins("group");
    const request = useDirectory(API_ROUTES.GROUP.GET_ALL,setGroupList);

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

    const matches=groupList.filter(g=>(!unreadOnly || activity[g._id]?.unread) && g.groupName.toLowerCase().includes(searchTerm.toLowerCase()));
    matches.sort((a,b)=>Number(pins.has(b._id))-Number(pins.has(a._id)));
    return <Collapsible open={unreadOnly || !!searchTerm || groupIsOpen} onOpenChange={setGroupIsOpen}>
        <CollapsibleTrigger className="section-title">Groups {request.state==="ready" && <span>{matches.length}</span>}<IoIosArrowDown/></CollapsibleTrigger>
        <CollapsibleContent>
            <DirectoryContent {...request} label="groups" rows={2}>
            {matches.map(group=><ThreadRow pinned={pins.has(group._id)} togglePin={toggle} key={group._id} id={group._id} index={groupList.indexOf(group)}
                title={group.groupName} photo={group.groupIcon} members={group.participants.length}/>)}
            {!matches.length && <p className="no-results">{searchTerm?"No matching groups":unreadOnly?"No unread groups":"No groups yet"}</p>}
            </DirectoryContent>
        </CollapsibleContent>
    </Collapsible>;
};
export default GroupList;
