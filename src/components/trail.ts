// A trail is a path through a 4×4 board. Each numbered stop must be visited in order.
export const stones = Array.from({length:16},(_,i)=>i)
const neighbors = stones.map(i=>stones.filter(j=>
    Math.abs(i%4-j%4)+Math.abs(Math.floor(i/4)-Math.floor(j/4))===1
))

export function options(path:number[], stops:number[]) {
    const next = stops.find(i=>!path.includes(i))
    return neighbors[path[path.length-1]].filter(i=>
        !path.includes(i) && (!stops.includes(i) || i===next) &&
        (i!==stops[stops.length-1] || path.length===15)
    )
}

export function solve(path:number[], stops:number[]):number[] | undefined {
    if(path.length===16) return path
    for(const i of options(path,stops)) {
        const solution = solve([...path,i],stops)
        if(solution) return solution
    }
}

export function dailyStops(day:number) {
    // Shuffle the search order deterministically, then place stops on a complete route.
    let seed = day+1
    const rank = stones.map(()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0)
    function build(path:number[]):number[] | undefined {
        if(path.length===16) return path
        const choices = neighbors[path[path.length-1]].filter(i=>!path.includes(i))
        for(const i of choices.sort((a,b)=>rank[a]-rank[b])) {
            const result = build([...path,i])
            if(result) return result
        }
    }
    const route = build([day%16])!
    return [0,3,7,11,15].map(i=>route[i])
}

export function localDay() {
    const date = new Date()
    return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
}
