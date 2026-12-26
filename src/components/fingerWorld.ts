export type Point = {x:number;y:number}
export type GameKind = "snap"|"hunt"
const tau=Math.PI*2
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)

export function world(ctx:CanvasRenderingContext2D,kind:GameKind){
    const w=ctx.canvas.width,h=ctx.canvas.height,unit=Math.min(w,h)/400
    const head={x:w*.3,y:h*.5}
    const body=Array.from({length:22},(_,i)=>({x:head.x-i*10*unit,y:head.y}))
    const sparks:Array<Point & {vx:number;vy:number;life:number;color:string}>=[]
    let target:Point|undefined
    let origin={...head}
    let phase:"seek"|"strike"|"rest"="seek"
    let elapsed=0,angle=0,score=0,lives=3,time=30,started=false
    let status="Show your index finger"
    const fly={x:w*.67,y:h*.44}
    function dot(x:number,y:number,r:number,color:string){
        ctx.fillStyle=color
        ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
    }
    function burst(at:Point,color:string){
        for(let i=0;i<18;i++){
            const speed=(50+Math.random()*190)*unit
            sparks.push({...at,vx:Math.cos(i*2.4)*speed,vy:Math.sin(i*2.4)*speed,life:.45,color})
        }
    }
    function dragon(t:number,open:number){
        body[0]={...head}
        for(let i=1;i<body.length;i++){
            const prev=body[i-1],p=body[i]
            const a=Math.atan2(p.y-prev.y,p.x-prev.x)
            p.x=prev.x+Math.cos(a)*9*unit
            p.y=prev.y+Math.sin(a)*9*unit
        }
        for(let i=body.length-1;i>0;i--){
            const p=body[i],r=(17-i*.64)*unit
            dot(p.x,p.y,r+2*unit,"#082630")
            dot(p.x,p.y,r,i%3===0?"#83f4bf":"#2aa699")
            dot(p.x,p.y-r*.42,r*.3,"#d4ffdb99")
        }
        ctx.save()
        ctx.translate(head.x,head.y);ctx.rotate(angle);ctx.scale(unit,unit)
        for(const side of [-1,1]){
            ctx.save()
            ctx.scale(1,side)
            ctx.rotate(-open)
            ctx.beginPath()
            ctx.moveTo(-15,0);ctx.lineTo(-34,-30);ctx.lineTo(-9,-22)
            ctx.bezierCurveTo(8,-28,36,-18,34,0)
            ctx.closePath()
            ctx.fillStyle="#49d5a7";ctx.strokeStyle="#082630";ctx.lineWidth=4
            ctx.fill();ctx.stroke()
            ctx.fillStyle="#fff7d7"
            for(let x=0;x<30;x+=10){
                ctx.beginPath();ctx.moveTo(x,-2);ctx.lineTo(x+5,7);ctx.lineTo(x+9,-2);ctx.fill()
            }
            dot(2,-16,10,"#092832");dot(2,-16,7,open>.2?"#ffad61":"#fff9c7")
            dot(5,-16+Math.sin(t*4),4,"#092832");dot(6,-18,1.5,"white")
            dot(25,-8,2,"#092832")
            ctx.restore()
        }
        ctx.restore()
    }
    function attack(t:number,dt:number,tip?:Point){
        if(phase==="seek"){
            head.x+=(w*.5+w*.28*Math.sin(t*1.4)-head.x)*dt*2
            head.y+=(h*.5+h*.27*Math.cos(t*1.8)-head.y)*dt*2
            angle=Math.atan2((tip?.y??h*.5)-head.y,(tip?.x??w*.5)-head.x)
            status=tip?"Tracking…":"Waiting for a target"
            elapsed=tip?elapsed+dt:0
            if(tip && elapsed>.48){
                origin={...head};target={...tip}
                elapsed=0;phase="strike";status="Dodge!"
            }
        } else if(phase==="strike" && target){
            elapsed+=dt
            const windup=Math.max(.32,.72-score*.035)
            const f=Math.min(1,Math.max(0,(elapsed-windup)/.23))
            head.x=origin.x+(target.x-origin.x)*f*f
            head.y=origin.y+(target.y-origin.y)*f*f
            ctx.strokeStyle="#ff765e";ctx.lineWidth=4*unit
            ctx.beginPath();ctx.arc(target.x,target.y,unit*(31+20*Math.max(0,1-elapsed/windup)),0,tau);ctx.stroke()
            dot(target.x,target.y,6*unit,"#ff765e")
            if(f===1){
                if(!tip) status="Tracking lost"
                else if(distance(tip,target)<33*unit){lives--;status=lives?"Chomp!":"Game over"}
                else {score++;status="Dodged!"}
                burst(head,status==="Dodged!"?"#95ffda":"#ff935e")
                phase="rest";elapsed=0
            }
        } else if((elapsed+=dt)>.7){phase="seek";elapsed=0}
        dragon(t,phase==="strike"?.54:.08+.04*Math.sin(t*5))
    }
    function hunt(t:number,dt:number,tip?:Point){
        if(tip) started=true
        if(started) time=Math.max(0,time-dt)
        status=!started?"Touch the glow":time===0?"Time’s up!":Math.ceil(time)+" seconds"
        fly.x+=Math.cos(t*3)*dt*45*unit
        fly.y+=Math.sin(t*4)*dt*50*unit
        ctx.save();ctx.shadowBlur=26*unit;ctx.shadowColor="#ffda49"
        for(const side of [-1,1]){
            ctx.beginPath()
            ctx.ellipse(fly.x+side*13*unit,fly.y-9*unit,9*unit,(10+4*Math.sin(t*38))*unit,side*.7,0,tau)
            ctx.fillStyle="#d6fffcdd";ctx.fill()
        }
        dot(fly.x,fly.y,13*unit,"#ffdb50");dot(fly.x,fly.y,7*unit,"#fffbd3")
        ctx.restore()
        if(tip && time>0 && distance(tip,fly)<32*unit){
            burst(fly,"#ffe574");score++
            fly.x=w*(.16+Math.random()*.68);fly.y=h*(.17+Math.random()*.66)
        }
    }
    return (t:number,dt:number,tip?:Point)=>{
        ctx.clearRect(0,0,w,h)
        if(kind==="snap") attack(t,dt,tip)
        else hunt(t,dt,tip)
        if(tip){
            dot(tip.x,tip.y,11*unit,"#102939")
            dot(tip.x,tip.y,8*unit,"#77fff6")
            dot(tip.x,tip.y,4*unit,"white")
        }
        for(let i=sparks.length-1;i>=0;i--){
            const p=sparks[i]
            p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt
            if(p.life<=0) sparks.splice(i,1)
            else dot(p.x,p.y,p.life*10*unit,p.color)
        }
        return {score,status,lives,over:lives===0||time===0}
    }
}
