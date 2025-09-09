const express = require('express')
const socket = require('socket.io')
const http = require('http')
const {Chess} = require('chess.js')

const path = require('path')
const { log } = require('console')

const app = express()
app.use(express.static(__dirname + '/public'))
const Server = http.createServer(app)
const io = socket(Server)

const chess = new Chess()
let players = {}
let curentPlayer = 'w'

app.set('view engine', 'ejs')
app.use(express.static(path.join(__dirname, 'public')))

app.get('/', function(req,res){
    res.render('index', {title: 'Chess Game'})
})

// io.on("connection", function(uniquesocket){
//     console.log("connected")
//     uniquesocket.on('disconnect', function(){
//         console.log('disconnected')
//     })
//     // uniquesocket.on('churan', function(){
//     //     io.emit("churan pappdi")
//     // })
// })

io.on("connection", function(uniquesocket){
    console.log("connected")
    if(!players.white){
        players.white = uniquesocket.id
        uniquesocket.emit('playerRole', 'w')
    } else if(!players.black){
        players.black = uniquesocket.id
        uniquesocket.emit('playerRole', 'b')
    } else{
        uniquesocket.emit('spectatorRole')
    }

    uniquesocket.on('disconnect', function(){
        if(uniquesocket.id === players.white){
            delete players.white
        } else if(uniquesocket.id === players.black){
            delete players.black
        }
    })

    uniquesocket.on('move', function(move){
        try {
            if(chess.turn() === 'w' && uniquesocket.id !== players.white){
                return
            }
            if(chess.turn() === 'b' && uniquesocket.id !== players.black){
                return
            }

            const result = chess.move(move)

            if(result){
                curentPlayer = chess.turn()
                io.emit('move', move)
                io.emit('boardState', chess.fen())
                // check for winner
                if(chess.isGameOver()){
                    if(chess.isCheckmate()){
                        const winner = chess.turn() === 'w' ? 'Black' : 'White'; // Previous player won
                        io.emit('gameOver', { type: 'checkmate', winner: winner });
                    } else if(chess.isDraw()){
                        io.emit('gameOver', { type: 'draw' });
                    }
                }
            } 
             else{
                console.log("Invalid move : ", move)
                uniquesocket.emit("invalidMove", move)
            }
        } catch (err) {
            console.log(err)
            uniquesocket.emit("invalidMove", move)
        }
    })
})

Server.listen(3000, function(){
    console.log('listening on port 3000')
})