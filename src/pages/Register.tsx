import { SavedCode } from "@/components/Recovery";
import {AuthLayout,PasswordField} from "@/components/Atmosphere";
import {ArrowRight,Camera} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "@/services/api";
import { useToast } from "@/hooks/use-toast";
import useChatStore from "@/store/useStore";

import { API_ROUTES } from "@/utils/ApiRoutes";
import { compressImage } from "@/utils/imageCompression";

export function Register() {
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [username, setUsername] = useState<string>("");
    const [profilePic, setProfilePic] = useState<File | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [previewImage, setPreviewImage] = useState<string | null>(null);

    const { toast } = useToast();
    const [registration, setRegistration] = useState<{data: Parameters<typeof setUser>[0]; recoveryCode: string} | null>(null);
    const { setUser } = useChatStore();
    const navigate = useNavigate();

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setProfilePic(selectedFile);
            const reader = new FileReader();
            reader.onload = (e) => {
                setPreviewImage(e.target?.result as string);
            };
            reader.readAsDataURL(selectedFile);
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            toast({
                title: "Invalid Email",
                description: "Please enter a valid email address.",
            });
            return;
        }

        if (!username?.trim()) {
            toast({
                title: "Username Required",
                description: "Please enter a username.",
            });
            return;
        }

        if (!password?.trim() || password.length < 6) {
            toast({
                title: "Invalid Password",
                description: "Password must be at least 6 characters long.",
            });
            return;
        }

        const formData = new FormData();
        formData.append("email", email);
        formData.append("password", password);
        formData.append("username", username);
        if (profilePic !== null) {
            try {
                const compressedFile = await compressImage(profilePic);
                formData.append("profilePic", compressedFile);
            } catch (error) {
                console.error("Image compression failed:", error);
                formData.append("profilePic", profilePic);
            }
        }

        try {
            setLoading(true);
            const res = await axios.post(
                API_ROUTES.AUTH.REGISTER,
                formData
            );
            if (res.data.status === "SUCCESS") {
                setRegistration(res.data);
                setPassword("");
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
                    title: "Registration failed",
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

    if(registration) return <AuthLayout><SavedCode code={registration.recoveryCode} done={()=>{
        setUser(registration.data);navigate("/");
    }}/></AuthLayout>;

    return <AuthLayout>
        <h1>Create account</h1>
        <p>Choose how you’ll appear in conversations.</p>
        <form onSubmit={handleSubmit}>
            <label className="photo-field">
                {previewImage?<img src={previewImage} alt="Profile preview"/>:<Camera size={20}/>}
                {previewImage?"Change photo":"Add a photo"} <span>Optional</span>
                <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange}/>
            </label>
            <label>Username<input value={username} required placeholder="Your name" autoComplete="username" onChange={e=>setUsername(e.target.value)}/></label>
            <label>Email<input value={email} required type="email" autoComplete="email" placeholder="name@example.com" onChange={e=>setEmail(e.target.value)}/></label>
            <div><label htmlFor="password">Password</label><PasswordField create password={password} change={setPassword}/></div>
            <button className="primary-action" disabled={loading}>{loading?"Creating account…":"Create account"}<ArrowRight size={18}/></button>
        </form>
        <footer>Already have an account? <button onClick={()=>navigate("/login")}>Sign in</button></footer>
    </AuthLayout>;
}
