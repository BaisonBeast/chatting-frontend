import type {Power} from "./duelPowers"
import type {Point} from "./fingerWorld"

type Phase = "watch"|"windup"|"slash"|"guard"|"return"
const home = {x:400,y:280}
const dist = (a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)

// Project the index finger from the middle knuckle through the tip.
// The wider release cone keeps small tracking errors from dropping the shield.
export function aiming(tip:Point,knuckle:Point|undefined,hero:Point,holding:boolean){
    const range=dist(tip,hero)
    if(!knuckle) return range < (holding?115:92)
    const length=dist(tip,knuckle)
    if(length<10) return false
    const dx=(tip.x-knuckle.x)/length,dy=(tip.y-knuckle.y)/length
    const x=hero.x-tip.x,y=hero.y-tip.y
    return range<58 || (x*dx+y*dy>0 && Math.abs(x*dy-y*dx)<(holding?108:80)+range*.06)
}

export function knightWorld(c:CanvasRenderingContext2D){
    let phase:Phase="watch",age=0,lives=5,score=0,guard=0,missing=0
    let hero={...home},from=hero,target=hero,face=1,status="Show your finger"
    let sword=-1,flash=0,lock=0
    let hp=5,armor=2,combo=0,best=0,followUp=false
    const spent = new Set<Power>()
    let protectedHit=false
    let wave=0
    const player={x:400,y:590}
    let anchor:Point|undefined,previous:Point|undefined
    let trail:Point[]=[]
    let impact=home,impactColor="#fff",caption=""
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches
    function hit(where:Point,color:string,text:string) {
        flash=.45;impact={...where};impactColor=color;caption=text
    }
    // Require a pass through the knight, not just a tap. Re-arm on the
    // opposite side so a return stroke works regardless of gesture speed.
    function crossed(p:Point,camera:boolean) {
        const old=previous
        previous=p
        // A jump between disconnected camera poses is not a continuous slash.
        if(camera && old && dist(old,p)>250) anchor=undefined
        if(!old || !anchor){
            if(dist(p,hero)>105) anchor=p
            return false
        }
        const dx=p.x-old.x,dy=p.y-old.y
        const u=Math.max(0,Math.min(1,((hero.x-old.x)*dx+(hero.y-old.y)*dy)/(dx*dx+dy*dy||1)))
        const near=dist(hero,{x:old.x+u*dx,y:old.y+u*dy})<88
        const len=dist(anchor,hero)||1
        const projection=((anchor.x-hero.x)*(p.x-hero.x)+(anchor.y-hero.y)*(p.y-hero.y))/len
        if(near && projection < -48 && dist(p,anchor)>150 && dist(old,p)>1){
            anchor=undefined
            if(dist(p,hero)>105) anchor=p
            return true
        }
        if(dist(p,hero)>105) anchor=p
        return false
    }
    const enter=(next:Phase,label:string)=>{
        phase=next;age=0;missing=0;status=label;from={...hero}
    }
    // A broken shield leaves the knight vulnerable, but he can still attack.
    function breakGuard(){
        armor=0
        followUp=false
        enter("return","Guard broken · swipe again")
    }
    const ink="#111b36",gold="#ffc469",blue="#334875",mint="#71ffed"
    function shape(d:string,fill:string|CanvasGradient,stroke=ink,width=5){
        const path=new Path2D(d)
        c.fillStyle=fill;c.fill(path)
        if(width){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path)}
    }
    function circle(x:number,y:number,r:number,color:string){
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
    }
    function ring(p:Point,r:number,color:string,width=4){
        c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2)
        c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    function knight(time:number){
        c.save();c.translate(hero.x,hero.y)
        c.rotate(phase==="windup"?-face*.15:phase==="slash"?face*.24:0)
        c.scale(face,1)
        c.lineJoin="round";c.lineCap="round"
        c.fillStyle="#09162c66";c.beginPath();c.ellipse(0,109,77,14,0,0,Math.PI*2);c.fill()
        const steel=c.createLinearGradient(-60,0,50,0)
        steel.addColorStop(0,"#6476ab");steel.addColorStop(.45,"#eefaff");steel.addColorStop(1,"#90aed1")
        const stride=phase==="slash"?18:0
        shape(`M-42 0 Q-82 10 -${110+12*Math.sin(time*5)} 85 L-76 74 L-78 94 L25 73 L37 7Z`,"#bc3657")
        for(const side of [-1,1]){
            c.save();c.scale(side,1);c.translate(stride,0)
            shape("M10 45 L44 44 L45 83 Q68 84 61 103 L14 103 L10 88Z",blue)
            shape("M10 61 L48 55 L45 78 L13 84Z",steel)
            c.restore()
        }
        c.translate(0,Math.sin(time*4)*3)
        shape("M-46 2 L41 2 L36 52 L0 71 L-37 54Z",steel)
        shape("M-39 34 L39 34 L40 50 L-39 50Z",blue)
        shape("M-12 34 L4 25 L19 38 L5 54Z",gold)
        // Plume, layered helm, brow and glowing visor.
        shape(`M0 -71 Q-23 -${148+6*Math.sin(time*5)} -91 -85 Q-57 -91 -56 -63 L-17 -49Z`,"#ed5063")
        shape("M-63 -21 Q-68 -83 -7 -89 Q59 -90 63 -29 L58 0 L8 19 L-54 2Z",steel)
        shape("M-12 -87 L-1 -99 L12 -88 L20 -39 L6 -25 L-7 -41Z",gold)
        shape("M-52 -42 L6 -32 L62 -43 L57 -15 L6 -3 L-48 -14Z",ink)
        const glow=hp<=2||phase==="windup"?"#ff785e":mint
        c.shadowColor=glow;c.shadowBlur=12
        shape("M-32 -32 L-7 -25 L-9 -17 L-28 -21Z M25 -24 L49 -33 L46 -22 L27 -16Z",glow,ink,0)
        c.shadowBlur=0
        shape("M-58 -11 L5 2 L56 -12 L49 7 L6 25 L-47 7Z",blue)
        c.restore()

        // Rotate the sword about the gauntlet in world space.
        c.save();c.translate(hero.x+face*48,hero.y+16);c.rotate(sword)
        shape("M-25 -6 H26 V6 H-25Z","#92503c")
        shape("M18 -12 L119 -10 L153 0 L119 10 L18 12Z","#efffff")
        shape("M23 0 L145 0 L116 8 L23 10Z","#8bb6d9",ink,0)
        shape("M11 -29 L27 -34 L22 0 L27 34 L11 29Z",gold)
        circle(-7,0,18,ink);circle(-7,0,13,"#98aed2")
        c.restore()

        if(!armor) return
        c.save();c.translate(hero.x-face*55*(1-guard),hero.y+35-guard*38)
        c.scale(.61+guard*.74,.61+guard*.74)
        if(guard>.5){c.shadowBlur=26;c.shadowColor=mint}
        shape("M0 -60 L63 -40 Q69 40 0 78 Q-69 40 -63 -40Z",gold)
        c.shadowBlur=0
        shape("M0 -47 L50 -31 Q52 29 0 62 Q-52 29 -50 -31Z",guard>.5?"#126775":blue)
        shape("M0 -36 L10 -4 L36 2 L10 12 L0 43 L-10 12 L-36 2 L-10 -4Z",guard>.5?mint:gold)
        if(armor===1) shape("M-18 -48 L-2 -22 L-17 -12 L12 15 L-4 37 L11 65","transparent",ink,6)
        c.restore()
    }
    function effects(){
        if(trail.length>1){
            c.save();c.lineCap="round";c.shadowBlur=14;c.shadowColor=mint
            for(let i=1;i<trail.length;i++){
                c.beginPath();c.moveTo(trail[i-1].x,trail[i-1].y);c.lineTo(trail[i].x,trail[i].y)
                c.lineWidth=i*1.6;c.strokeStyle=mint;c.globalAlpha=i/trail.length;c.stroke()
            }
            c.restore()
        }
        if(!flash) return
        const f=1-flash/.45
        c.save()
        c.globalAlpha=Math.min(1,flash*5)
        c.strokeStyle=impactColor;c.lineWidth=5;c.lineCap="round"
        if(!reduced) for(let i=0;i<18;i++){
            const a=i*2.4, r=45+f*(72+i%5*20)
            const x=Math.cos(a),y=Math.sin(a)
            c.beginPath();c.moveTo(impact.x+x*r,impact.y+y*r)
            c.lineTo(impact.x+x*(r+22),impact.y+y*(r+22));c.stroke()
        }
        c.font="900 40px system-ui";c.textAlign="center";c.lineJoin="round"
        const y=Math.max(58,impact.y-115-f*40)
        const x=Math.min(600,Math.max(200,impact.x))
        c.strokeStyle=ink;c.lineWidth=9;c.strokeText(caption,x,y)
        c.fillStyle=impactColor;c.fillText(caption,x,y)
        c.restore()
    }
    return (time:number,delta:number,tip?:Point,knuckle?:Point,power?:Power)=>{
        const dt=Math.min(.1,delta)
        flash=Math.max(0,flash-dt)
        wave=Math.max(0,wave-dt)
        if(power && !spent.has(power)){
            if(power==="Shockwave" && armor){
                spent.add(power)
                breakGuard()
                wave=.55
                hit(hero,"#d8b3ff","SHOCKWAVE")
            }else if(power==="Barrier"){
                spent.add(power)
                protectedHit=true
                hit(tip??player,"#85ccff","BARRIER")
            }else if(power==="Heal" && lives<5){
                spent.add(power)
                const gain=Math.min(2,5-lives)
                lives+=gain
                hit(tip??player,mint,"+"+gain+" HP")
            }
        }
        const aimed=tip && aiming(tip,knuckle,hero,phase==="guard")
        if(!tip){
            // Losing sight of the hand cannot cost a life or score a dodge.
            previous=anchor=undefined;trail=[];lock=0
        }else{
            age+=dt
            trail.push({...tip})
            if(trail.length>10) trail.shift()
            lock=aimed?lock+dt:0
            if(crossed(tip,!!knuckle)){
                combo++;best=Math.max(best,combo);score+=combo*10
                followUp=false
                if(armor){
                    if(armor===1) breakGuard()
                    else {armor--;enter("guard","Shield cracked")}
                    hit(hero,gold,armor?"CLANG":"BREAK")
                }else{
                    hp--;armor=hp?2:0;score+=50
                    enter("return",hp?"Direct hit!":"Victory")
                    hit(hero,mint,"−1 HP")
                }
            }else if(armor && phase!=="guard" && lock>=.06){
                if(phase==="windup"||phase==="slash"){
                    score+=10;hit(hero,mint,"PARRY")
                }
                enter("guard","Shield up!")
            }else if(phase==="guard"){
                missing=aimed?0:missing+dt
                if(missing>.18) enter("return","Ready")
            }else if(phase==="watch"){
                face=tip.x>=hero.x?1:-1
                status="Spotted!"
                if(age>.35){
                    target={...tip};followUp=hp<=2
                    enter("windup",followUp?"Double strike!":"Aim or dodge!")
                }
            }else if(phase==="windup"){
                if(age>1.05) enter("slash","Strike!")
            }else if(phase==="slash"){
                const f=Math.min(1,age/.32)
                const range=dist(from,target)
                const reach=Math.max(0,1-178/range)*f*f
                hero={x:from.x+(target.x-from.x)*reach,y:from.y+(target.y-from.y)*reach}
                if(f===1){
                    if(dist(target,tip)<48){
                        if(protectedHit){
                            protectedHit=false
                            hit(target,"#85ccff","BLOCKED")
                            enter("return","Barrier blocked the hit")
                        }else{
                            lives--;combo=0;hit(target,"#ff917a","−1 HP")
                            enter("return",lives?"Hit!":"Defeat")
                        }
                    }else {score+=15;hit(target,gold,"MISS");enter("return","Dodged!")}
                    if(followUp && lives){
                        followUp=false;target={...tip};face=tip.x>=hero.x?1:-1
                        enter("windup","Second strike!")
                    }
                }
            }else{
                const f=1-Math.pow(1-Math.min(1,age/.65),3)
                hero={x:from.x+(home.x-from.x)*f,y:from.y+(home.y-from.y)*f}
                if(f===1) enter("watch","Ready")
            }
        }
        guard+=((phase==="guard"?1:0)-guard)*Math.min(1,dt*16)
        const aim=Math.atan2(target.y-hero.y-16,target.x-hero.x-face*48)
        const desired=phase==="slash"?aim:face===1?(phase==="windup"?-1.96:-.88):(phase==="windup"?-1.18:-2.26)
        const diff=desired-sword
        sword+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*24)
        c.clearRect(0,0,800,800)
        c.save()
        const shade=c.createRadialGradient(400,355,205,400,400,570)
        shade.addColorStop(0,"transparent");shade.addColorStop(1,hp<=2?"#721a2ac9":"#091128be")
        c.fillStyle=shade;c.fillRect(0,0,800,800)
        if(!reduced) for(let i=0;i<28;i++){
            circle((i*173+Math.sin(time+i)*16)%800,800-(i*217+time*24)%800,1+i%3,"#ffd79299")
        }
        c.restore()
        if(phase==="windup"||phase==="slash"){
            c.save();c.setLineDash([9,13]);c.strokeStyle="#ffb992";c.lineWidth=4
            c.beginPath();c.moveTo(hero.x,hero.y);c.lineTo(target.x,target.y);c.stroke();c.restore()
            ring(target,48,"#ff785e",6)
        }
        if(phase==="slash"){
            c.save();c.translate(hero.x+face*48,hero.y+16)
            c.shadowColor=gold;c.shadowBlur=20;c.strokeStyle="#ffdc82ca";c.lineWidth=17
            c.beginPath();c.arc(0,0,137,sword-face*1.5,sword,face===-1);c.stroke()
            c.restore()
        }
        knight(time)
        if(wave && !reduced){
            c.save()
            c.globalAlpha=wave/.55
            c.shadowBlur=30;c.shadowColor="#a881ff"
            ring(hero,80+(.55-wave)*760,"#d6b4ff",15)
            ring(hero,65+(.55-wave)*590,"#ffffff",4)
            c.restore()
        }
        if(protectedHit){
            c.save()
            const center=tip??player
            circle(center.x,center.y,54,"#4198ff42")
            c.shadowColor="#399aff";c.shadowBlur=16
            ring(center,54,"#a7edff",6)
            c.restore()
        }
        effects()
        if(tip){
            if(knuckle){
                const len=dist(tip,knuckle)||1
                const scale=aimed?dist(tip,hero)/len:90/len
                c.beginPath();c.moveTo(tip.x,tip.y)
                c.lineTo(tip.x+(tip.x-knuckle.x)*scale,tip.y+(tip.y-knuckle.y)*scale)
                c.strokeStyle=aimed?mint:"#ffffffaa";c.lineWidth=5;c.stroke()
            }
            circle(tip.x,tip.y,15,ink);circle(tip.x,tip.y,10,mint)
        }
        return {score,lives,hp,armor,combo,best,spent:[...spent],protectedHit,status:tip?status:"Show your finger to fight",over:!lives||!hp}
    }
}
