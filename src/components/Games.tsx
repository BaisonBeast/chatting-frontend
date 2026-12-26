import {Knight,Snapjaw,Fireflies} from "./FingerGames"
import {useEffect, useState} from "react"
import {Swords,Camera,ScanLine,ArrowLeft, ChevronRight, Gamepad2, Grid3X3, Layers, Lightbulb, RotateCcw, Moon, Sun, Leaf, Flame, Snowflake, Cloud} from "lucide-react"
import {Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger} from "./ui/dialog"
import {playTurn, puzzle, shuffle, toggleLights, winningLine} from "./gameRules"
import "./games.css"

const games = [
    {title:"Knight Duel · AR",hint:"Swipe through the knight twice to break his shield, then strike again. Point at him to parry or dodge the red ring. Move out of view to pause.",icon:Swords,Board:Knight},
    {title:"Memory", hint:"Find six matching pairs.", icon:Layers, Board:Memory},
    {title:"Tic-Tac-Toe", hint:"Play against the computer. You’re X.", icon:Grid3X3, Board:Crosses},
    {title:"Lights Out", hint:"Turn off every light. Each tap flips a tile and its direct neighbors.", icon:Lightbulb, Board:Lights},
    {title:"Snapjaw · AR",hint:"Let the creature spot your finger. When the red ring appears, move away before it bites. Three bites end the round.",icon:Camera,Board:Snapjaw},
    {title:"Firefly Hunt · AR",hint:"Touch glowing fireflies with your fingertip. Catch as many as you can in 30 seconds.",icon:ScanLine,Board:Fireflies}
]

export default function Games({compact=false}:{compact?:boolean}) {
    const [game, choose] = useState<typeof games[number]>()
    const [round, restart] = useState(0)
    return <Dialog onOpenChange={open => {if (!open) choose(undefined)}}>
        <DialogTrigger className="play-games" title="Play games" aria-label="Play games">
            <Gamepad2 size={19}/>{!compact && "Play games"}
        </DialogTrigger>
        <DialogContent className={game?.Board===Knight?"arcade duel":"arcade"}>
            {game && <button className="games-back" onClick={()=>choose(undefined)}><ArrowLeft size={16}/> All games</button>}
            <div>
                <DialogTitle className="game-title">{game?.title ?? "Quick games"}</DialogTitle>
                <DialogDescription className="game-hint">{game?.hint ?? "Play solo while you wait for a reply."}</DialogDescription>
            </div>
            {game ? <>
                <game.Board key={round}/>
                {game.Board!==Knight && game.Board!==Snapjaw && game.Board!==Fireflies && <button className="game-reset" onClick={()=>restart(r=>r+1)}><RotateCcw size={15}/> New round</button>}
            </> : <div>{games.map(item=>
                <button className="game-choice" key={item.title} onClick={()=>choose(item)}>
                    <item.icon size={24}/>{item.title}<ChevronRight size={17}/>
                </button>)}</div>}
        </DialogContent>
    </Dialog>
}

function Crosses() {
    const [cells,set] = useState<string[]>(()=>Array(9).fill(""))
    const line = winningLine(cells)
    const over = !!line || cells.every(Boolean)
    return <>
        <div className="tiles thirds">{cells.map((mark,i)=>
            <button key={i} disabled={over || !!mark} aria-label={`Square ${i+1}, ${mark || "empty"}`}
                data-lit={line?.includes(i)} onClick={()=>set(playTurn(cells,i))}>{mark}</button>)}</div>
        <p role="status">{line ? cells[line[0]]==="X" ? "You win!" : "Computer wins" : over ? "A draw!" : "Your move"}</p>
    </>
}

function Lights() {
    const [cells,set] = useState(puzzle)
    const [moves,count] = useState(0)
    const done = !cells.some(Boolean)
    return <>
        <div className="tiles lights">{cells.map((on,i)=>
            <button key={i} aria-pressed={on} aria-label={`Light ${i+1}`} data-lit={on} disabled={done}
                onClick={()=>{set(toggleLights(cells,i)); count(moves+1)}}><Lightbulb size={22}/></button>)}</div>
        <p role="status">{done && "Solved! · "}{moves} moves</p>
    </>
}

const symbols = [Moon,Sun,Leaf,Flame,Snowflake,Cloud]
const names = ["Moon","Sun","Leaf","Flame","Snowflake","Cloud"]
function Memory() {
    const [deck] = useState(()=>shuffle([...symbols.keys(),...symbols.keys()]))
    const [shown,show] = useState<number[]>([])
    const [found,save] = useState<number[]>([])
    const [tries,count] = useState(0)
    useEffect(()=>{
        if (shown.length !== 2) return
        const timer = window.setTimeout(()=>show([]),800)
        return ()=>window.clearTimeout(timer)
    },[shown])
    function flip(i:number) {
        if (shown.length === 2) return
        if (!shown.length) return show([i])
        count(tries+1)
        if (deck[shown[0]] === deck[i]) {
            save([...found,deck[i]])
            show([])
        } else show([...shown,i])
    }
    return <>
        <div className="tiles">{deck.map((id,i)=>{
            const Icon = symbols[id]
            const matched = found.includes(id)
            const visible = matched || shown.includes(i)
            return <button key={i} data-lit={matched} disabled={visible} aria-label={`Card ${i+1}, ${visible ? names[id] : "hidden"}`}
                onClick={()=>flip(i)}>{visible ? <Icon size={24}/> : "?"}</button>
        })}</div>
        <p role="status">{found.length===6 ? "All matched!" : found.length+" / 6 pairs"} · {tries} attempts</p>
    </>
}
