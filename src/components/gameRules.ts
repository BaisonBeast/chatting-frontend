export function shuffle<T>(items: T[]) {
    const result = [...items]
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
}

const lines = [
    [0,1,2], [3,4,5], [6,7,8], [0,3,6],
    [1,4,7], [2,5,8], [0,4,8], [2,4,6]
]

export function winningLine(board: string[]) {
    return lines.find(([a,b,c]) => board[a] && board[a] === board[b] && board[b] === board[c])
}

export function playTurn(board: string[], position: number) {
    const next = [...board]
    next[position] = "X"
    if (winningLine(next) || next.every(Boolean)) return next
    const free = shuffle(next.map((_,i) => i).filter(i => !next[i]))
    const finish = (mark: string) => free.find(i =>
        winningLine(next.map((cell,j) => i === j ? mark : cell)))
    const reply = finish("O") ?? finish("X") ?? (next[4] ? free[0] : 4)
    next[reply] = "O"
    return next
}

export function toggleLights(board: boolean[], position: number) {
    return board.map((on,i) => {
        const distance = Math.abs(i % 4 - position % 4) + Math.abs((i >> 2) - (position >> 2))
        return distance <= 1 ? !on : on
    })
}

export function puzzle() {
    // Every toggle undoes itself, so reversing the scramble always solves it.
    const dark = Array<boolean>(16).fill(false)
    const moves = shuffle(dark.map((_,i) => i)).slice(0,5)
    const board = moves.reduce(toggleLights, dark)
    return board.some(Boolean) ? board : toggleLights(dark, 5)
}
