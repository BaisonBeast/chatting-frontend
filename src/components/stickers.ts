const pack = [
    ["Hey!", "cat", "#ffb575", "wink"],
    ["Love", "bear", "#f8a6ba", "love"],
    ["LOL", "frog", "#9bdfad", "laugh"],
    ["Wow!", "star", "#ffd665", "wow"],
    ["Thanks", "bear", "#ddbaf6", "smile"],
    ["Yes!", "star", "#feb476", "laugh"],
    ["Oops", "cat", "#b2caff", "wow"],
    ["Cool", "frog", "#80ddcb", "shades"],
    ["Sleepy", "cat", "#c4b8fd", "sleep"],
    ["Please", "frog", "#bcdf83", "please"],
    ["Yay!", "bear", "#ffcf74", "wink"],
    ["Hugs", "star", "#ffabb6", "love"]
] as const

const shapes = {
    cat:"M24 69 Q18 3 40 17 L69 35 Q90 29 111 35 L140 17 Q162 4 156 69 C182 157 -2 157 24 69Z",
    frog:"M26 68 C17 20 60 10 77 39 Q90 36 103 39 C120 10 163 20 154 68 C188 151 -8 151 26 68Z",
    bear:"M37 55 C6 27 47 2 65 34 Q90 24 115 34 C133 2 174 27 143 55 C210 165 -30 165 37 55Z",
    star:"M75 21 Q90 -1 105 21 L121 46 L156 54 Q178 58 159 78 L138 98 L141 130 Q142 146 121 137 L90 120 L59 137 Q38 146 39 130 L42 98 L21 78 Q2 58 24 54 L59 46Z"
}
const ink = "#30263b"
function art([label,kind,color,mood]:typeof pack[number]) {
    const eyes = [-1,1].map(side=>{
        const x=90+side*28
        let eye='<ellipse rx="5" ry="8"/>'
        if(mood==="love") eye='<path fill="#cc2557" d="M0 11C-28 -8 -6 -17 0 -6C6 -17 28 -8 0 11"/>'
        if(mood==="please") eye='<circle r="11"/><circle cx="-3" cy="-3" r="4" fill="white"/>'
        if(mood==="laugh" || (mood==="wink" && side===1)) eye='<path d="M-9 2Q0 -10 9 2" fill="none" stroke-width="5" stroke="'+ink+'"/>'
        if(mood==="sleep") eye='<path d="M-8 0Q0 9 8 0" fill="none" stroke-width="4" stroke="'+ink+'"/>'
        return '<g transform="translate('+x+' 72)">'+eye+'</g>'
    }).join("")
    const mouth = mood==="laugh" ? '<path d="M74 86H106C105 113 75 113 74 86"/><ellipse cx="90" cy="101" rx="8" ry="4" fill="#ff808f"/>' :
        mood==="wow" || mood==="sleep" ? '<ellipse cx="90" cy="92" rx="7" ry="9"/>' :
        '<path d="M79 86Q90 99 101 86" fill="none" stroke="'+ink+'" stroke-width="5"/>'
    return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 180 180">
        <g fill="${ink}" stroke-linecap="round" stroke-linejoin="round">
        <path d="${shapes[kind]}" stroke="white" stroke-width="15"/>
        <path d="${shapes[kind]}" stroke="${ink}" fill="${color}" stroke-width="5"/>
        <g fill="#f46978" opacity=".65"><ellipse cx="50" cy="91" rx="10" ry="5"/><ellipse cx="130" cy="91" rx="10" ry="5"/></g>
        ${eyes}${mouth}
        ${mood==="shades"?'<path d="M40 62H140Q133 105 98 72H82Q47 105 40 62"/><path d="M61 68L55 74M118 68L112 74" stroke="white" stroke-width="4"/>':""}
        <path d="M15 26L18 36L28 39L18 42L15 52L12 42L2 39L12 36Z M159 100L163 112L175 116L163 120L159 132L155 120L143 116L155 112Z" fill="#ffdc63" stroke="${ink}" stroke-width="3"/>
        <text x="90" y="155" text-anchor="middle" transform="rotate(-5 90 140)" font-family="Arial,sans-serif" font-size="31" font-weight="900" stroke="white" stroke-width="12" paint-order="stroke">${label}</text>
        </g></svg>`
}

export const stickers = pack.map(entry=>({
    name:entry[0],
    filename:"chizzel-sticker-"+entry[0]+".png",
    src:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(art(entry))
}))
export function stickerName(filename?:string){
    return stickers.find(item=>item.filename===filename)?.name
}

export async function stickerFile(item:typeof stickers[number]){
    const img = new Image()
    img.src = item.src
    await img.decode()
    const canvas=document.createElement("canvas")
    canvas.width=canvas.height=360
    const ctx=canvas.getContext("2d")
    if(!ctx) throw new Error("Canvas unavailable")
    ctx.drawImage(img,0,0)
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"))
    if(!blob) throw new Error("PNG export failed")
    return new File([blob],item.filename,{type:"image/png"})
}
