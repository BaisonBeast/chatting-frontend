import { useToast } from "@/hooks/use-toast";
import axios from "@/services/api";
import useChatStore from "@/store/useStore";
import { API_ROUTES } from "@/utils/ApiRoutes";

export function usePartner(){
    const user=useChatStore(state=>state.user);
    const {toast}=useToast();
    const openPartner = async () => {
        if (!user || user.email.startsWith("demo_")) return;
        // Open during the click so browsers allow the simulator. Transfer
        // the session to this same-origin tab without exposing it in a URL.
        const partner = window.open("about:blank", "_blank");
        if (!partner) {
            toast({title:"Allow pop-ups to open the test partner"});
            return;
        }
        try {
            const {data} = await axios.post(API_ROUTES.AUTH.DEMO_USER, {email:user.email});
            partner.sessionStorage.removeItem("chizzel-guest");
            partner.sessionStorage.setItem("chizzel-simulator", JSON.stringify(data.data));
            partner.opener = null;
            partner.location.replace("/?simulator=true");
        } catch {
            partner.close();
            toast({title:"Could not open the simulator",variant:"destructive"});
        }
    };

    return openPartner;
}
