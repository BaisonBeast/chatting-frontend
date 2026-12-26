import type {Point} from "./fingerWorld"

export const powers = ["Shockwave","Barrier","Heal"] as const
export type Power = typeof powers[number]
export const gestures:Record<Power,string> = {Shockwave:"Open palm",Barrier:"Fist",Heal:"V sign"}

// Compare fingertip reach to the middle joint, independent of camera orientation.
export function recognize(hand:Point[]):Power|undefined {
    const distance=(a:number,b:number)=>Math.hypot(hand[a].x-hand[b].x,hand[a].y-hand[b].y)
    const palm=distance(0,9)
    if(palm<28) return
    const fingers=[8,12,16,20].map(i=>(distance(0,i)-distance(0,i-2))/palm)
    const [index,middle,ring,pinky]=fingers
    if(fingers.every(n=>n>.17) && distance(8,20)>palm*.95) return "Shockwave"
    if(fingers.every(n=>n<-.04)) return "Barrier"
    if(index>.22 && middle>.22 && ring<0 && pinky<0 && distance(8,12)>palm*.42) return "Heal"
}

// Require a stable pose across camera samples, then a release before another cast.
export function poseLatch(){
    let previous:Power|undefined, since=0, last=0, fired=false
    return (pose:Power|undefined,ms:number)=>{
        if(!pose || pose!==previous || ms-last>300){
            previous=pose
            since=ms
            fired=false
        }
        last=ms
        if(pose && !fired && ms-since>=450){
            fired=true
            return pose
        }
    }
}
