const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const tile = 30;

let nivel = 1;
let score = 0;
let nomeJogador = "";
let ranking = JSON.parse(localStorage.getItem("pacmanRanking")) || [];

let pacman = { x:1, y:1, dx:0, dy:0 };
let boca = true;
let angulo = 0;

let poder = false;
let tempoPoder = 0;

let mapa = [];
let fantasmas = [];

const eat = document.getElementById("eat");
const power = document.getElementById("power");
const death = document.getElementById("death");
const music = document.getElementById("music");

function startGame(){
  nomeJogador = prompt("Digite seu nome:") || "Jogador";
  document.getElementById("menu").style.display = "none";
  canvas.style.display = "block";
  music.volume = 0.4;
  music.play();
  carregarNivel();
  loop();
}

function gerarMapa(){
  let size = Math.min(9 + Math.floor(nivel/2), 15);
  let m = [];
  for(let y=0;y<size;y++){
    let row=[];
    for(let x=0;x<size;x++){
      if(x===0||y===0||x===size-1||y===size-1) row.push(1);
      else if(Math.random()<0.15) row.push(1);
      else if(Math.random()<0.05) row.push(4);
      else row.push(0);
    }
    m.push(row);
  }
  m[1][1]=2;
  return m;
}

function criarFantasmas(){
  fantasmas=[];
  const tipos=["blinky","pinky","inky","clyde"];
  let qtd=Math.min(1+Math.floor(nivel/3),4);
  for(let i=0;i<qtd;i++){
    fantasmas.push({x:mapa.length-2,y:mapa.length-2,tipo:tipos[i]});
  }
}

function carregarNivel(){
  mapa = gerarMapa();
  pacman.x=1; pacman.y=1;
  criarFantasmas();
}

function desenharMapa(){
  for(let y=0;y<mapa.length;y++){
    for(let x=0;x<mapa[y].length;x++){
      if(mapa[y][x]===1){
        ctx.fillStyle="blue";
        ctx.fillRect(x*tile,y*tile,tile,tile);
      }
      if(mapa[y][x]===0){
        ctx.fillStyle="white";
        ctx.beginPath();
        ctx.arc(x*tile+15,y*tile+15,4,0,Math.PI*2);
        ctx.fill();
      }
      if(mapa[y][x]===4){
        ctx.fillStyle="pink";
        ctx.beginPath();
        ctx.arc(x*tile+15,y*tile+15,6,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
}

function desenharPacman(){
  boca=!boca;
  let abertura=boca?0.25:0.05;
  ctx.save();
  ctx.translate(pacman.x*tile+15,pacman.y*tile+15);
  ctx.rotate(angulo);
  ctx.fillStyle="yellow";
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.arc(0,0,12,abertura*Math.PI,(2-abertura)*Math.PI);
  ctx.fill();
  ctx.restore();
}

function desenharFantasma(f){
  const cores={blinky:"red",pinky:"pink",inky:"cyan",clyde:"orange"};
  ctx.fillStyle=poder?"blue":cores[f.tipo];
  ctx.beginPath();
  ctx.arc(f.x*tile+15,f.y*tile+15,12,0,Math.PI*2);
  ctx.fill();
}

function moverPacman(){
  let nx=pacman.x+pacman.dx;
  let ny=pacman.y+pacman.dy;
  if(mapa[ny] && mapa[ny][nx]!==1){
    pacman.x=nx; pacman.y=ny;
    if(mapa[ny][nx]===0){ score+=10; eat.play(); }
    if(mapa[ny][nx]===4){ poder=true; tempoPoder=300; score+=50; power.play(); }
    mapa[ny][nx]=2;
  }
}

function moverFantasma(f){
  let dx=pacman.x-f.x;
  let dy=pacman.y-f.y;
  let mx=dx?dx/Math.abs(dx):0;
  let my=dy?dy/Math.abs(dy):0;

  if(f.tipo==="blinky") tentarMover(f,mx,my);
  if(f.tipo==="pinky") tentarMover(f,pacman.dx,pacman.dy);
  if(f.tipo==="inky") tentarMover(f,Math.random()<0.5?mx:0,Math.random()<0.5?my:0);
  if(f.tipo==="clyde"){
    if(Math.abs(dx)+Math.abs(dy)<4) tentarMover(f,-mx,-my);
    else tentarMover(f,mx,my);
  }
}

function tentarMover(f,mx,my){
  let nx=f.x+mx, ny=f.y+my;
  if(mapa[ny] && mapa[ny][nx]!==1){ f.x=nx; f.y=ny; }
}

function colisao(){
  fantasmas.forEach((f,i)=>{
    if(f.x===pacman.x && f.y===pacman.y){
      if(poder){
        fantasmas.splice(i,1);
        score+=200;
      }else{
        salvarRanking();
        death.play();
        music.pause();
        alert("GAME OVER");
        location.reload();
      }
    }
  });
}

function salvarRanking(){
  ranking.push({nome:nomeJogador,score});
  ranking.sort((a,b)=>b.score-a.score);
  ranking=ranking.slice(0,5);
  localStorage.setItem("pacmanRanking",JSON.stringify(ranking));
}

function loop(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  desenharMapa();
  desenharPacman();
  fantasmas.forEach(desenharFantasma);
  moverPacman();
  fantasmas.forEach(moverFantasma);
  colisao();
  if(poder && --tempoPoder<=0) poder=false;

  ctx.fillStyle="white";
  ctx.fillText(`Nível: ${nivel}`,10,20);
  ctx.fillText(`Score: ${score}`,10,40);

  requestAnimationFrame(loop);
}

document.addEventListener("keydown",e=>{
  if(e.key==="ArrowUp"){pacman.dx=0;pacman.dy=-1;angulo=-0.5*Math.PI;}
  if(e.key==="ArrowDown"){pacman.dx=0;pacman.dy=1;angulo=0.5*Math.PI;}
  if(e.key==="ArrowLeft"){pacman.dx=-1;pacman.dy=0;angulo=Math.PI;}
  if(e.key==="ArrowRight"){pacman.dx=1;pacman.dy=0;angulo=0;}
});

["up","down","left","right"].forEach(id=>{
  document.getElementById(id).onclick=()=>{
    document.dispatchEvent(new KeyboardEvent("keydown",{key:
      id==="up"?"ArrowUp":id==="down"?"ArrowDown":id==="left"?"ArrowLeft":"ArrowRight"}));
  };
});
