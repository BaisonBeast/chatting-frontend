export const prompts = [
    "What song would play over the opening credits of your day?",
    "If we opened a tiny café, what would our signature dish be?",
    "What’s the last photo on your phone that made you laugh?",
    "You get one free flight tomorrow. Where are you going?",
    "What’s a completely useless skill you’re secretly great at?",
    "Which childhood snack deserves a comeback?",
    "What’s something you’d love to learn together?",
    "If we swapped playlists for a week, what would surprise me?",
    "What’s one small thing that made today better?",
    "Would you rather explore the ocean floor or walk on the moon?"
]

export function nextPrompt(previous:string) {
    const options = prompts.filter(p=>p!==previous)
    return options[Math.floor(Math.random()*options.length)]
}
