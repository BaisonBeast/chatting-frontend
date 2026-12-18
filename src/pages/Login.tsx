import { Recovery } from "@/components/Recovery";
import {AuthLayout,PasswordField} from "@/components/Atmosphere";
import {startGuest} from "@/services/guest";
import {ArrowRight,UserRound} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "@/services/api";
import { useToast } from "@/hooks/use-toast";
import useChatStore from "@/store/useStore";

import { API_ROUTES } from "@/utils/ApiRoutes";

export default function Login() {
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);

    const [creatingGuest,setCreatingGuest] = useState(false);
    const navigate = useNavigate();
    const { toast } = useToast();

    const { setUser } = useChatStore();

    const handleGuest = async () => {
        if (loading || creatingGuest) return;
        setCreatingGuest(true);
        try {
            setUser(await startGuest());
            navigate("/", {replace:true});
        } catch {
            toast({title:"Could not start guest mode",description:"Check your connection and try again.",variant:"destructive"});
        } finally {
            setCreatingGuest(false);
        }
    };

    const handleLogin = async () => {
        if (loading || creatingGuest) return;
        if (!email?.trim() || !password?.trim()) {
            toast({ title: `Please provide the credentials...` });
            return;
        }
        try {
            setLoading(true);
            const res = await axios.post(API_ROUTES.AUTH.LOGIN, {
                email,
                password,
            });
            if (res.data.status === "SUCCESS") {
                setUser(res.data.data);
                toast({
                    title: `${res.data.message}`,
                    description: `Welcome ${res.data.data.username}`,
                });
                setEmail("");
                setPassword("");
                navigate("/");
            } else {
                toast({
                    title: "Please try again..",
                    description: `${res.data.message}`,
                });
            }
        } catch (err: any) {
            if (err.response && err.response.data) {
                const { message } = err.response.data;
                toast({
                    title: "Invalid credentials",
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

    return <AuthLayout>
        <h1>Welcome back</h1>
        <p>Sign in to continue your conversations.</p>
        <form onSubmit={e=>{e.preventDefault();handleLogin();}}>
            <label>Email<input required type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></label>
            <div>
                <div className="password-row"><label htmlFor="password">Password</label>
                    <Recovery initialEmail={email} onReset={address=>{setEmail(address);setPassword("");}}/>
                </div>
                <PasswordField password={password} change={setPassword}/>
            </div>
            <button className="primary-action" disabled={loading || creatingGuest}>{loading?"Signing in…":"Sign in"}<ArrowRight size={18}/></button>
        </form>
        <button className="guest-action" aria-describedby="guest-info" disabled={loading || creatingGuest} onClick={handleGuest}>
            <UserRound size={17}/>{creatingGuest?"Preparing your chats…":"Continue as guest"}
        </button>
        <div id="guest-info">Guest access ends when you close this tab. Messages and uploads remain on the server.</div>
        <footer>New to Chizzel? <button disabled={creatingGuest} onClick={()=>navigate("/register")}>Create account</button></footer>
    </AuthLayout>;
}
