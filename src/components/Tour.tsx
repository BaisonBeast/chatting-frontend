import Daybreak from "./Daybreak";
import {useState} from "react"
import {useLocation, Link} from "react-router-dom"
import {ArrowUpRight, ArrowUp, FileText, MessagesSquare, Search, Shuffle, Video, Mic, PhoneOff, Star, Plus, Sun, Moon, Asterisk, CheckCheck} from "lucide-react"
import Games from "./Games"
import {nextPrompt,prompts} from "./prompts"
import "./tour.css"

const chapters = [
    {icon:MessagesSquare,title:"Make a plan together",text:"Invite a friend by email or bring everyone into a group. Share photos, videos and files as you chat in real time."},
    {icon:Search,title:"Find the details later",text:"Search by text, file name or email. Open Links or Files to narrow the list, or star an important message and jump straight back to it."},
    {icon:Video,title:"Talk face to face",text:"Start a one-to-one video call from a direct chat. Mute your mic or switch your camera off whenever you like."}
]
const questions = [
    ["Can I try Chizzel on my own?", "Choose Continue as guest on the sign-in page. Open your test partner in a second tab to try both sides of a conversation or a call. You’ll also have a group called Guest lounge."],
    ["What happens when I close a guest tab?", "Guest access ends when you close the tab. Messages and uploads remain on the server. Use sample content to try it out, and create an account for conversations you want to return to."],
    ["What can I do with a message?", "Use the message menu to like, star or copy text. You can edit your own text and delete your own messages. Tap the sticker icon beside emoji to send a sticker instantly without losing your draft. The composer also supports emoji and voice dictation in supported browsers."],
    ["How do I keep up with a busy inbox?", "Pin a chat or group to keep it at the top of its list. Unread shows new activity from this session. While you read older messages, a button counts new arrivals and takes you back to the latest message."],
    ["Can I reuse a reply?", "Open the magnifying glass in a chat and choose Replies. Save a phrase, then select it to add it to your draft without sending. Replies, pins and stars stay in this browser, or just this tab for guests."],
    ["Can I change the look?", "Use the sun and moon switch for light or dark mode. The mountain button in a chat toggles the wallpaper. You can pause the moving lake on the welcome screen."],
    ["Do I need an account for games?", "All six games run in your browser. You can play solo here or open the gamepad beside Messages while you wait for a reply."]
]

function Preview({page}:{page:number}){
    return <div className="tour-scene" aria-label="Illustrative preview">
        <div key={page} className="tour-sample">
            {page===2 ? <div className="sample-call">
                <strong>AM</strong><b>Ari Morgan</b><small>Video call · 02:14</small>
                <div><Mic/><PhoneOff/><Video/></div>
            </div> : <>
                <header><span>W</span><div>Weekend crew<small>3 members</small></div>{page===0?<MessagesSquare/>:<Search/>}</header>
                {page===0 ? <div className="sample-thread">
                    <p><b>Ari</b>Sunrise at the lake tomorrow?</p>
                    <p>I’m in. I’ll bring coffee. <CheckCheck size={15}/></p>
                    <p><b>Sam</b>Meet at the north gate at 6.</p>
                    <p><FileText size={18}/> Trail map.pdf</p>
                </div> : <div className="sample-search">
                    <div><Search size={16}/> Trail</div>
                    <small>2 results</small>
                    <p><Star size={16}/> The north <mark>trail</mark> opens at six.</p>
                    <p><FileText size={16}/> <mark>Trail</mark> map.pdf</p>
                </div>}
            </>}
        </div>
        <small>Preview · 0{page+1} / 03</small>
    </div>
}

export default function Tour(){
    const [page,select] = useState(0)
    const [idea,setIdea] = useState(prompts[0])
    const login=useLocation().pathname==="/login"
    return <section className="tour" id="discover" aria-label="Discover Chizzel">
        <nav aria-label="Product tour">
            <a href="#access"><img src="/mark.svg" alt="Chizzel"/></a>
            <a href="#features">Features</a><a href="#play">Play</a><a href="#questions">FAQ</a>
            <a href="#access">{login?"Sign in":"Sign up"} <ArrowUp size={14}/></a>
        </nav>
        <section className="tour-intro" id="features">
            <h2>From a quick hello<br/>to <em>weekend plans.</em></h2>
            <p>Chizzel is a place to message friends, gather the group and catch up on video. Here’s how a trip to the lake might come together.</p>
        </section>
        <div className="tour-feature">
            <Preview page={page}/>
            <div className="chapters">
                {chapters.map(({icon:Icon,title,text},i)=><div key={title}>
                    <button aria-expanded={page===i} aria-controls={"chapter-"+i} onClick={()=>select(i)}>
                        <Icon size={22}/>{title}<ArrowUpRight size={19}/>
                    </button>
                    <p id={"chapter-"+i} hidden={page!==i}>{text}</p>
                </div>)}
            </div>
        </div>
        <section id="play">
            <h2>Give the chat <em>a little play.</em></h2>
            <div className="tour-play">
                <article>
                    <div className="game-art" aria-hidden="true"><span><Moon/></span><span><Sun/></span><span><Moon/></span></div>
                    <h3>Got a minute?</h3>
                    <p>Duel a knight, dodge Snapjaw or catch fireflies with your finger in AR. You can also play Memory, Tic-Tac-Toe and Lights Out.</p>
                    <Games/>
                </article>
                <article>
                    <Asterisk className="tour-spark" size={54}/>
                    <h3>Break the ice</h3>
                    <p key={idea} aria-live="polite">{idea}</p>
                    <button onClick={()=>setIdea(nextPrompt(idea))}><Shuffle size={17}/>Another question</button>
                </article>
            </div>
            <p className="tour-tip">In a chat, open Search → Fun to add a question, a dice roll or a coin flip to your draft.</p>
            <div className="tour-break">
                <div><h3>Take a moment for yourself.</h3>
                <p>Trace today’s trail, set a focus timer, jot down a thought or draw a kaleidoscope. Open Daybreak here or beside Unread in your inbox.</p></div>
                <Daybreak/>
            </div>
        </section>
        <section id="questions">
            <h2>Good to know.</h2>
            <div>{questions.map(([q,a])=><details key={q}><summary>{q}<Plus size={19}/></summary><p>{a}</p></details>)}</div>
        </section>
        <footer>
            <h2>Who’s on your mind?</h2>
            <div><a href="#access">{login?"Sign in":"Create account"}<ArrowUp/></a>
            <Link to={login?"/register":"/login"} onClick={()=>window.scrollTo(0,0)}>{login?"Create account":"Sign in or try guest access"}<ArrowUpRight/></Link></div>
        </footer>
    </section>
}
