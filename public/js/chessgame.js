const socket = io()

// socket.emit('churan')
// socket.on('churan pappdi', function(){
//     console.log('churan pappdi received')
// })

const chess = new Chess()
const boardElement = document.querySelector('.chessboard')


let draggedPiece = null
let sourceSquare = null
let playerRole = null


const renderBoard = () =>{
    const board = chess.board()
    boardElement.innerHTML = ''
    board.forEach((row, rowindex) => {
        row.forEach((square, squareindex) =>{
            const squareElement = document.createElement('div')
            squareElement.classList.add(
                "square",
                (rowindex + squareindex) % 2 === 0 ? 'light' : 'dark'
            )
            squareElement.dataset.row = rowindex
            squareElement.dataset.col = squareindex

            if(square){
                const pieceElement = document.createElement('div')
                pieceElement.classList.add(
                    "piece",
                    square.color === 'w' ? 'white' : 'black'
                )
                pieceElement.innerText = getPeiceUnicode(square)
                pieceElement.draggable = playerRole === square.color

                pieceElement.addEventListener("dragstart", (e) =>{
                    if(pieceElement.draggable){
                        draggedPiece = pieceElement
                        sourceSquare = {row : rowindex, col : squareindex}
                        e.dataTransfer.setData("text/plain", "")
                    }
                })
                pieceElement.addEventListener("dragend", (e) =>{
                    draggedPiece = null
                    sourceSquare = null
                })
                squareElement.appendChild(pieceElement)
            }

            squareElement.addEventListener("dragover", function(e){
                e.preventDefault()
            })

            squareElement.addEventListener("drop", function(e){
                e.preventDefault()
                if(draggedPiece){
                    const targetSource = {
                        row : parseInt(squareElement.dataset.row),
                        col : parseInt(squareElement.dataset.col)
                    }
                    handleMove(sourceSquare, targetSource)
                }
            })
            boardElement.appendChild(squareElement)
        })
        
    });

    if(playerRole === "b"){
        boardElement.classList.add("flipped")
    } else{
        boardElement.classList.remove("flipped")
    }
    
}

const handleMove = (source, target) =>{
    const move = {
        from : `${String.fromCharCode(97 + source.col)}${8 - source.row}`,
        to : `${String.fromCharCode(97 + target.col)}${8 - target.row}`,
        promotion : "q",
    }
    // socket.emit("move", move)
    // Validate the move locally before emitting
    const result = chess.move(move);
    if (result) {
        chess.undo(); // Undo the move locally since the server will validate it
        socket.emit("move", move);
    } else {
        console.log("Invalid move attempted:", move);
    }
}

const getPeiceUnicode = (piece) =>{
    const unicodePieces = {
        'P' : '\u2659',
        'N' : '\u2658',
        'B' : '\u2657',
        'R' : '\u2656',
        'Q' : '\u2655',
        'K' : '\u2654',
        'p' : '\u265F',
        'n' : '\u265E',
        'b' : '\u265D',
        'r' : '\u265C',
        'q' : '\u265B',
        'k' : '\u265A'
    }

    return unicodePieces[piece.type] || "";
    // return unicodePieces[piece.color === 'w' ? piece.type.toUpperCase() : piece.type] || ""

    // const unicodePieces = {
    //    // White pieces (outlined/hollow)
    //    'P' : '♙', 'N' : '♘', 'B' : '♗', 'R' : '♖', 'Q' : '♕', 'K' : '♔',
    //    // Black pieces (filled/solid) 
    //    'p' : '♟', 'n' : '♞', 'b' : '♝', 'r' : '♜', 'q' : '♛', 'k' : '♚'
    // }
    // return unicodePieces[piece.color === 'w' ? piece.type.toUpperCase() : piece.type] || ""

}

socket.on("playerRole", function(role){
    playerRole = role
    renderBoard()
})

socket.on("spectatorRole", function(role){
    playerRole = null
    renderBoard()
})

socket.on("boardState", function(fen){
    chess.load(fen)
    renderBoard()
})

socket.on("move", function(move){
    chess.move(move)
    renderBoard()
})

renderBoard()