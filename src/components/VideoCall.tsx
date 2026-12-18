import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react";
import { useSocket } from "@/context/SocketContext";

export type Call = { id:string; peer:string; name:string; incoming:boolean };
export type Signal = { id:string; from:string; name:string; kind:string; value?:any };

export default function VideoCall({call, onEnd}: {call:Call; onEnd:()=>void}) {
    const {socket}=useSocket();
    const local=useRef<HTMLVideoElement>(null);
    const remote=useRef<HTMLVideoElement>(null);
    const [status,setStatus]=useState(call.incoming?"Incoming call":"Calling…");
    const [stream,setStream]=useState<MediaStream>();
    const [muted,setMuted]=useState(false);
    const [cameraOff,setCameraOff]=useState(false);
    const answer=useRef(()=>{});
    const hangup=useRef(()=>{});
    const end=useRef(onEnd);
    end.current=onEnd;

    useEffect(()=>{
        if (!socket?.connected) {
            setStatus("You’re offline. Reconnect and try again.");
            hangup.current=()=>end.current();
            return;
        }
        let stopped=false;
        let media:MediaStream|undefined;
        let pc:RTCPeerConnection|undefined;
        let starting=false;
        const pending:RTCIceCandidateInit[]=[];
        const send=(kind:string,value?:unknown)=>socket.emit("rtc",{to:call.peer,id:call.id,kind,value});
        const timeout=window.setTimeout(()=>finish("Call timed out. Please try again."),45000);

        function finish(reason="",notify=true) {
            if (!stopped) {
                stopped=true;
                window.clearTimeout(timeout);
                if (notify && socket?.connected) send("end");
                pc?.close();
                media?.getTracks().forEach(t=>t.stop());
            }
            if (reason) { setStatus(reason); setStream(undefined); }
            else end.current();
        }
        hangup.current=()=>finish();
        async function start() {
            if (starting || stopped) return;
            starting=true;
            setStatus("Allow camera and microphone access to connect.");
            try {
                const devices=navigator.mediaDevices;
                if (!devices?.getUserMedia) throw Error("Media unavailable");
                media=await devices.getUserMedia({audio:true,video:true});
            } catch {
                if (!stopped) finish("Camera or microphone unavailable. Check device permissions and try again.");
                return;
            }
            if (stopped) { media.getTracks().forEach(t=>t.stop()); return; }
            setStream(media);
            if (local.current) local.current.srcObject=media;
            setStatus("Connecting…");
            pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});
            const peer=pc;
            peer.onicecandidate=e=>{ if (e.candidate && !stopped) send("ice",e.candidate.toJSON()); };
            peer.ontrack=e=>{ if (remote.current) remote.current.srcObject=e.streams[0]; };
            peer.onconnectionstatechange=()=>{
                if (stopped) return;
                if (peer.connectionState==="connected") { window.clearTimeout(timeout); setStatus(""); }
                if (peer.connectionState==="failed") finish("Could not connect. Try a different network.");
            };
            media.getTracks().forEach(t=>peer.addTrack(t,media!));
            if (call.incoming) send("accept");
            else {
                await peer.setLocalDescription(await peer.createOffer());
                if (!stopped) send("offer",peer.localDescription);
            }
        }
        const failed=()=>{if (!stopped) finish("Call setup failed. Please try again.");};
        answer.current=()=>{if(call.incoming) start().catch(failed);};
        async function receive({from,id,kind,value}:Signal) {
            if (stopped || id!==call.id || from!==call.peer) return;
            if (kind==="end") return finish("Call ended",false);
            if (kind==="busy") return finish("Contact is busy",false);
            if (kind==="accept" && !call.incoming) return start();
            if (kind==="ice") {
                if (pc?.remoteDescription) await pc.addIceCandidate(value);
                else if (pending.length<128) pending.push(value);
                return;
            }
            if (!pc || kind!==(call.incoming?"offer":"answer") || value?.type!==kind) return;
            await pc.setRemoteDescription(value);
            for (const ice of pending.splice(0)) await pc.addIceCandidate(ice);
            if (call.incoming && !stopped) {
                await pc.setLocalDescription(await pc.createAnswer());
                if (!stopped) send("answer",pc.localDescription);
            }
        }
        const signal=(event:Signal)=>{receive(event).catch(failed);};
        const offline=()=>{if(!stopped) finish("Connection lost",false);};
        socket.on("rtc",signal);
        socket.on("disconnect",offline);
        if (!call.incoming) send("ring");
        return ()=>{
            socket.off("rtc",signal);
            socket.off("disconnect",offline);
            stopped=true;
            window.clearTimeout(timeout);
            media?.getTracks().forEach(t=>t.stop());
            pc?.close();
        };
    },[call,socket]);

    return <div role="dialog" aria-label="Video call" className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
        <div className="relative w-full max-w-4xl bg-gray-900 rounded-2xl overflow-hidden shadow-2xl aspect-video min-h-80 text-white">
            <video playsInline autoPlay ref={remote} className="absolute inset-0 w-full h-full object-contain"/>
            <video playsInline muted autoPlay ref={local} className={stream && !cameraOff ? "absolute top-3 right-3 w-1/5 rounded-lg" : "hidden"}/>
            {status && <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pb-12">
                <h2 className="text-2xl font-bold">{call.name}</h2>
                <p role="status" className="mt-2">{status}</p>
            </div>}
            <div className="absolute bottom-5 inset-x-0 flex items-center justify-center gap-4">
                {status==="Incoming call" && <button className="rounded-full bg-green-600 px-5 py-3" onClick={()=>answer.current()}>Answer</button>}
                {stream && <button aria-label="Toggle microphone" aria-pressed={muted} onClick={()=>{
                    stream.getAudioTracks().forEach(t=>t.enabled=muted); setMuted(!muted);
                }}>{muted?<MicOff/>:<Mic/>}</button>}
                <button className="rounded-full bg-red-600 p-3" aria-label={status==="Incoming call"?"Decline":"End call"} onClick={()=>hangup.current()}>
                    {status==="Incoming call"?"Decline":<PhoneOff/>}
                </button>
                {stream && <button aria-label="Toggle camera" aria-pressed={cameraOff} onClick={()=>{
                    stream.getVideoTracks().forEach(t=>t.enabled=cameraOff); setCameraOff(!cameraOff);
                }}>{cameraOff?<VideoOff/>:<Video/>}</button>}
            </div>
        </div>
    </div>;
}
