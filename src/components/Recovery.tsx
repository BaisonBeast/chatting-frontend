import { useState } from "react";
import api from "@/services/api";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";

export function SavedCode({code, done}: {code: string; done: () => void}) {
    return <div className="space-y-4">
        <h2 className="text-xl font-semibold">Save your recovery code</h2>
        <p className="text-sm text-gray-600">Keep this one-time code in a password manager. You’ll need it if you forget your password. Any previous code has expired.</p>
        <code className="block break-all rounded bg-blue-50 p-3 select-all">{code}</code>
        <Button onClick={done}>I saved my code</Button>
    </div>;
}

export function Recovery({settings = false, initialEmail = "", onReset}: {
    settings?: boolean; initialEmail?: string; onReset?: (email: string) => void;
}) {
    const [open,setOpen] = useState(false);
    const [code,setCode] = useState("");
    const [busy,setBusy] = useState(false);
    const [error,setError] = useState("");
    const [email,setEmail] = useState(initialEmail);
    function toggle(next:boolean) {
        if (busy || code) return;
        setOpen(next);
        setError("");
        setEmail(initialEmail);
    }
    return <Dialog open={open} onOpenChange={toggle}>
        <DialogTrigger asChild>
            <button type="button" className="text-sm text-blue-600 hover:underline">
                {settings ? "Generate recovery code" : "Forgot password?"}
            </button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
            <DialogHeader>
                <DialogTitle>{settings ? "Account recovery" : "Reset password"}</DialogTitle>
                <DialogDescription>{code ? (settings ? "Code generated." : "Your password has been changed. Sign in again after saving your new code.") :
                    settings ? "Confirm your password to replace your previous recovery code." :
                    "Use the code you saved at signup or generated in Settings. If you’re still signed in elsewhere, you can generate one there."}</DialogDescription>
            </DialogHeader>
            {code ? <SavedCode code={code} done={()=>{
                setCode(""); setOpen(false);
                if (!settings) onReset?.(email);
            }}/> : <form className="grid gap-4" onSubmit={async event=>{
                event.preventDefault();
                const fields = Object.fromEntries(new FormData(event.currentTarget));
                setBusy(true); setError("");
                try {
                    const url = settings ? "recovery-code" : "reset-password";
                    const {data} = await api.post("/api/chatUser/"+url,fields);
                    setCode(data.recoveryCode);
                } catch (err:any) {
                    setError(err.response?.data?.message || "Could not complete recovery. Please try again.");
                } finally { setBusy(false); }
            }}>
                {!settings && <>
                    <label>Email<Input name="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
                    <label>Recovery code<Input name="code" required autoComplete="off" /></label>
                </>}
                <label>{settings ? "Current password" : "New password (8 or more characters)"}
                    <Input type="password" name="password" required minLength={settings ? 1 : 8} maxLength={512} autoComplete={settings ? "current-password" : "new-password"}/>
                </label>
                {error && <p role="alert" className="text-red-600">{error}</p>}
                <Button disabled={busy}>{busy ? "Please wait…" : settings ? "Generate code" : "Reset password"}</Button>
            </form>}
        </DialogContent>
    </Dialog>;
}
