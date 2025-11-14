// ======================================================================
// ## VARIÁVEIS GLOBAIS
// ======================================================================
let nave;             // Objeto Nave do Jogador
let pontuacao = 0;    // Pontuação atual
let jogoAtivo = true; // Estado do jogo
let naveVelocidade = 6;
let somTiro; 
let somExplosao; // NOVO: Variável para o som de explosão

// Gerenciadores
let gerenciadorFases;

// Fundos e Efeitos
let estrelas = [];
let numEstrelas = 100;
let velocidadeFundo = 1.5;
let tempoUltimaPerdaVida = 0;
let intervaloInvulneravel = 2000;

// Balas (Geral)
let balas = [];
let inimigoBalas = [];
let balaVelocidade = -9;
let inimigoBalaVelocidade = 5;

// Tiro do Jogador
let tempoUltimoTiro = 0;
let intervaloTiroBase = 250;
let intervaloTiroRapido = 100;

// Power-Ups
let powerUps = [];
let powerUpVelocidade = 3;
let tempoFimPowerUp = 0;
let duracaoPowerUp = 7000;
let chanceSpawnPowerUp = 0.15;

// Inimigos e Obstáculos
let inimigos = [];
let inimigoLargura = 40;
let inimigoAltura = 30;
let obstaculos = []; 
const chanceSpawnObstaculo = 0.05; 

// Variáveis de Cor (HSB)
const inimigoPadraoCor = {h: 0, s: 100, b: 100};       // Vermelho
const inimigoTanqueCor = {h: 60, s: 100, b: 100};      // Amarelo
const inimigoAtiradorCor = {h: 240, s: 100, b: 100};    // Azul
const inimigoRastreadorCor = {h: 180, s: 80, b: 90};   // Ciano
const inimigoBonusCorDef = {h: 30, s: 100, b: 100};     // Laranja
const obstaculoCor = {h: 120, s: 80, b: 60};            // Verde Escuro
const inimigoNaveCor = {h: 300, s: 80, b: 90};         // Roxo/Magenta


// ======================================================================
// ## CLASSE GERENCIADOR DE FASES
// ======================================================================

class GerenciadorFases {
    constructor() {
        this.faseAtual = 1;
        this.pontosProximaFase = 1000;
        this.inimigoVelocidadeBase = 2;
        this.spawnIntervalo = 1200;
        this.tempoUltimoSpawn = 0;
        this.tempoMensagem = 0; 
    }

    avancarFase() {
        this.faseAtual++;
        this.inimigoVelocidadeBase = min(this.inimigoVelocidadeBase + 0.4, 6);
        this.spawnIntervalo = max(this.spawnIntervalo - 180, 400);
        this.pontosProximaFase = pontuacao + (1000 * this.faseAtual);

        console.log(`NOVA FASE: ${this.faseAtual}. Velocidade Base: ${this.inimigoVelocidadeBase.toFixed(1)}, Intervalo Spawn: ${this.spawnIntervalo}ms`);
        this.mostrarMensagemFase();
    }
    
    gerenciarSpawn() {
        if (millis() > this.tempoUltimoSpawn + this.spawnIntervalo) {
            
            spawnInimigo();
            this.tempoUltimoSpawn = millis();

            if (this.faseAtual >= 2 && random() < chanceSpawnObstaculo) {
                spawnObstaculoEspinho();
            }
        }
    }

    obterTipoInimigo() {
        let x = random(inimigoLargura / 2, width - inimigoLargura / 2);
        let y = -inimigoAltura;
        let tipoInimigo = random();
        let fase = this.faseAtual;

        // Inimigo Nave (Raro e Difícil, a partir da Fase 5)
        if (fase >= 5 && tipoInimigo < 0.05) {
            return new InimigoNave(x, y);
        }

        if (tipoInimigo < 0.08) {
            return new InimigoBonus(x, y);
        }
        if (fase >= 3 && tipoInimigo < 0.20) {
            return new InimigoRastreador(x, y);
        }
        if (fase >= 2 && tipoInimigo < 0.40) {
            return new InimigoAtirador(x, y);
        }
        if (fase >= 4 && tipoInimigo < 0.60) {
            return new InimigoTanque(x, y);
        }
        return new InimigoPadrao(x, y);
    }

    mostrarMensagemFase() {
        this.tempoMensagem = millis() + 2000;
    }

    desenharMensagemFase() {
        if (this.tempoMensagem > 0 && millis() < this.tempoMensagem) {
            let tempoRestante = this.tempoMensagem - millis();
            let alfa = map(tempoRestante, 2000, 0, 255, 0, true);
            
            fill(0, 0, 100, alfa);
            textSize(48);
            textAlign(CENTER, CENTER);
            text(`FASE ${this.faseAtual}`, width / 2, height / 2);
        }
    }
}


// ======================================================================
// ## CLASSES DE ENTIDADES BASE
// ======================================================================

class InimigoBase {
    constructor(x, y, velocidade, largura, altura, cor, pontos, vida) {
        this.x = x;
        this.y = y;
        this.velocidade = velocidade;
        this.largura = largura;
        this.altura = altura;
        this.cor = color(cor.h, cor.s, cor.b);
        this.pontos = pontos;
        this.vida = vida;
        this.vidaMax = vida;
        this.tempoUltimoAtaque = 0; 
        this.tempoUltimoDano = 0; 
        this.intervaloInvulneravelDano = 100; 
    }

    mover() {
        this.y += this.velocidade;
    }

    mostrar() {
        rectMode(CENTER);

        // Efeito de piscar ao levar dano
        let tempoAtual = millis();
        let piscando = this.vidaMax > 1 && tempoAtual < this.tempoUltimoDano + this.intervaloInvulneravelDano;

        if (piscando && floor(tempoAtual / 50) % 2 === 0) {
            // Não desenha o corpo principal, cria o efeito de piscar
        } else {
            // Desenha o corpo do inimigo (pode ser sobrescrito)
            fill(this.cor);
            rect(this.x, this.y, this.largura, this.altura);
        }
        
        // Desenha a barra de vida se tiver mais de 1 de vida
        if (this.vidaMax > 1) {
            let vidaY = this.y + this.altura * 0.7; 
            let vidaAltura = this.altura * 0.15;

            fill(hue(this.cor), saturation(this.cor) * 0.5, brightness(this.cor) * 0.3);
            rect(this.x, vidaY, this.largura * 0.8, vidaAltura);

            fill(this.cor);
            let larguraVida = map(this.vida, 0, this.vidaMax, 0, this.largura * 0.8);
            rect(this.x - (this.largura * 0.8 - larguraVida) / 2, vidaY, larguraVida, vidaAltura);
        }
        
        rectMode(CORNER);
    }

    levarDano(dano = 1) {
        this.vida -= dano;
        if (this.vida > 0) {
            this.tempoUltimoDano = millis(); 
        }
        return this.vida <= 0;
    }
}


class InimigoBala {
    constructor(x, y, angulo, velocidade = inimigoBalaVelocidade) { 
        this.x = x;
        this.y = y;
        this.raio = 3;
        this.velX = velocidade * cos(angulo);
        this.velY = velocidade * sin(angulo);
        this.cor = color(30, 100, 100); 
    }

    mover() {
        this.x += this.velX;
        this.y += this.velY;
    }

    mostrar() {
        fill(this.cor);
        noStroke();
        ellipse(this.x, this.y, this.raio * 2, this.raio * 2);
    }
}

class ObstaculoEspinho {
    constructor(largura, altura) {
        this.x = random(largura / 2, width - largura / 2);
        this.y = -altura;
        this.largura = largura;
        this.altura = altura;
        this.velocidade = gerenciadorFases.inimigoVelocidadeBase * 1.5; 
        this.cor = color(obstaculoCor.h, obstaculoCor.s, obstaculoCor.b);
    }

    mover() {
        this.y += this.velocidade;
    }

    mostrar() {
        fill(this.cor);
        rectMode(CENTER);
        rect(this.x, this.y, this.largura, this.altura * 0.7);

        let espinhoAltura = this.altura * 0.4;
        let espinhoBase = this.y - this.altura * 0.35;
        let pontaY = espinhoBase - espinhoAltura;
        fill(0, 0, 100); 

        triangle(this.x - this.largura / 3, espinhoBase, this.x - this.largura / 6, espinhoBase, this.x - this.largura / 4, pontaY);
        triangle(this.x - this.largura / 12, espinhoBase, this.x + this.largura / 12, espinhoBase, this.x, pontaY * 0.8);
        triangle(this.x + this.largura / 6, espinhoBase, this.x + this.largura / 3, espinhoBase, this.x + this.largura / 4, pontaY);

        rectMode(CORNER);
    }
}


// ======================================================================
// ## CLASSES DE INIMIGOS ESPECÍFICOS
// ======================================================================

class InimigoPadrao extends InimigoBase {
    constructor(x, y) {
        let vel = gerenciadorFases.inimigoVelocidadeBase * 1.1;
        super(x, y, vel, inimigoLargura, inimigoAltura, inimigoPadraoCor, 10, 1);
    }
}

class InimigoTanque extends InimigoBase {
    constructor(x, y) {
        let vel = gerenciadorFases.inimigoVelocidadeBase * 0.7;
        super(x, y, vel, inimigoLargura * 1.5, inimigoAltura * 1.5, inimigoTanqueCor, 50, 3);
    }
}

class InimigoRastreador extends InimigoBase {
    constructor(x, y) {
        let vel = gerenciadorFases.inimigoVelocidadeBase * 0.8;
        super(x, y, vel, inimigoLargura * 1.1, inimigoAltura * 1.1, inimigoRastreadorCor, 20, 1);
        this.velocidadeLateralMax = 1.5; 
        this.aceleracaoLateral = 0.2; 
        this.velXAtual = 0; 
    }

    mover() {
        super.mover();
        let dir = nave.x - this.x;
        let alvoVelX = 0;

        if (abs(dir) > 5) {
            alvoVelX = dir > 0 ? this.velocidadeLateralMax : -this.velocidadeLateralMax;
        }

        this.velXAtual += (alvoVelX - this.velXAtual) * 0.1; // Suaviza o movimento
        
        this.x += this.velXAtual;
        this.x = constrain(this.x, this.largura / 2, width - this.largura / 2);
    }
}

class InimigoAtirador extends InimigoBase {
    constructor(x, y) {
        let vel = gerenciadorFases.inimigoVelocidadeBase * 0.5;
        super(x, y, vel, inimigoLargura * 1.2, inimigoAltura * 1.2, inimigoAtiradorCor, 30, 2);
        this.intervaloSalva = 3500; 
        this.intervaloTiroSalva = 250; 
        this.numTirosSalva = 3; 
        this.tirosDisparados = 0; 
        this.tempoUltimoTiro = millis() + random(500, 1500); 
        this.tempoInicioSalva = this.tempoUltimoTiro;
    }

    mover() {
        this.x += sin(frameCount * 0.03) * 1;
        super.mover();
        this.atacar();
    }

    atacar() {
        let tempoAtual = millis();
        if (this.tirosDisparados === 0 && tempoAtual > this.tempoInicioSalva + this.intervaloSalva) {
            this.tirosDisparados = 1;
            this.tempoUltimoTiro = tempoAtual; 
            this.tempoInicioSalva = tempoAtual; 
            this._dispararTiro();
        } 
        else if (this.tirosDisparados > 0 && this.tirosDisparados < this.numTirosSalva && tempoAtual > this.tempoUltimoTiro + this.intervaloTiroSalva) {
            this.tirosDisparados++;
            this.tempoUltimoTiro = tempoAtual;
            this._dispararTiro();
        } 
        else if (this.tirosDisparados >= this.numTirosSalva && tempoAtual > this.tempoUltimoTiro + 500) { 
             this.tirosDisparados = 0; 
        }
    }

    _dispararTiro() {
        // Melhoria: atira 3 projéteis com ligeira dispersão (salva)
        let anguloBase = atan2(nave.y - this.y, nave.x - this.x);
        let dispersao = radians(5); // 5 graus de dispersão para cada lado

        inimigoBalas.push(new InimigoBala(this.x, this.y + this.altura/2, anguloBase - dispersao)); // Esquerda
        inimigoBalas.push(new InimigoBala(this.x, this.y + this.altura/2, anguloBase)); // Centro
        inimigoBalas.push(new InimigoBala(this.x, this.y + this.altura/2, anguloBase + dispersao)); // Direita
    }

    mostrar() {
        if (this.tirosDisparados > 0 && millis() < this.tempoUltimoTiro + 100) {
            fill(0, 0, 100); 
            rectMode(CENTER);
            rect(this.x, this.y, this.largura, this.altura);
            rectMode(CORNER);
        } else {
            super.mostrar();
        }
    }
}

class InimigoNave extends InimigoBase {
    constructor(x, y) {
        let vel = gerenciadorFases.inimigoVelocidadeBase * 0.9;
        super(x, y, vel, 50, 50, inimigoNaveCor, 150, 4); 
        
        this.largura = 50;
        this.altura = 50;
        this.corBase = inimigoNaveCor.h;
        this.tempoUltimoTiro = millis();
        this.intervaloTiro = 800;
        this.tirosPorRajada = 3;
        this.tirosAtuais = 0;
        this.intervaloTiroRajada = 100;
        this.tempoUltimoTiroRajada = 0;
    }
    
    mover() {
        super.mover();
        
        let alvoX = nave.x;
        let dir = alvoX - this.x;
        
        this.x += dir * 0.02; // Movimento suave lateral
        this.x = constrain(this.x, this.largura / 2, width - this.largura / 2);

        this.atacar();
    }
    
    atacar() {
        let tempoAtual = millis();
        
        if (this.tirosAtuais === 0 && tempoAtual > this.tempoUltimoTiro + this.intervaloTiro) {
            this.tirosAtuais = 1;
            this.tempoUltimoTiro = tempoAtual;
            this.tempoUltimoTiroRajada = tempoAtual;
            this._dispararTiro();
        } 
        else if (this.tirosAtuais > 0 && this.tirosAtuais < this.tirosPorRajada && tempoAtual > this.tempoUltimoTiroRajada + this.intervaloTiroRajada) {
            this.tirosAtuais++;
            this.tempoUltimoTiroRajada = tempoAtual;
            this._dispararTiro();
        }
        else if (this.tirosAtuais >= this.tirosPorRajada && tempoAtual > this.tempoUltimoTiroRajada + 500) {
            this.tirosAtuais = 0;
        }
    }

    _dispararTiro() {
        // Angulo reto para baixo (HALF_PI)
        inimigoBalas.push(new InimigoBala(this.x, this.y + this.altura/2, HALF_PI, 6)); 
        inimigoBalas.push(new InimigoBala(this.x + this.largura/4, this.y + this.altura/2, HALF_PI, 6)); 
        inimigoBalas.push(new InimigoBala(this.x - this.largura/4, this.y + this.altura/2, HALF_PI, 6)); 
    }

    mostrar() {
        let tempoAtual = millis();
        let piscando = tempoAtual < this.tempoUltimoDano + this.intervaloInvulneravelDano && floor(tempoAtual / 50) % 2 === 0;

        if (piscando) {
             // Apenas mostra a barra de vida, não o corpo da nave para piscar
        } else {

            noStroke();
            let topoY = this.y - this.altura * 0.4;
            let baseMeioY = this.y + this.altura * 0.5;
            let lateralX = this.largura / 2;
            let centroY = this.y + 5;
            
            // Desenho da Nave Inimiga (inversa)
            fill(this.corBase, 90, 60);
            triangle(this.x, topoY, this.x + lateralX, baseMeioY, this.x, centroY + 10);

            fill(this.corBase, 90, 75);
            triangle(this.x, topoY, this.x - lateralX, baseMeioY, this.x, centroY + 10);

            fill(this.corBase, 80, 95);
            triangle(this.x - lateralX / 4, topoY + 10, this.x + lateralX / 4, topoY + 10, this.x, topoY - 5);

            fill(0, 100, 100); 
            ellipse(this.x, topoY + 10, 10, 10);

            // Propulsão (Fogo Azul)
            let f = map(sin(frameCount * 0.05), -1, 1, 10, 25);
            fill(200, 100, 100);
            triangle(this.x - lateralX / 3, baseMeioY, this.x + lateralX / 3, baseMeioY, this.x, baseMeioY + f);
        }

        super.mostrar(); // Chama a exibição da barra de vida (se tiver > 1)
    }
}


class InimigoBonus extends InimigoBase {
    constructor(x, y) {
        // Inimigos Bônus não têm barra de vida, então vidaMax = 1
        super(x, y, 3.5, 30, 30, inimigoBonusCorDef, 100, 1); 
    }

    mover() {
        this.x += sin(frameCount * 0.05) * 2;
        super.mover();
    }

    mostrar() {
        let brilho = map(sin(frameCount * 0.1), -1, 1, 80, 100);
        let h = hue(this.cor);
        let s = saturation(this.cor);

        fill(h, s, brilho);
        noStroke();
        ellipse(this.x, this.y, this.largura, this.altura);
        
        let pulso = map(sin(frameCount * 0.1), -1, 1, this.largura * 1.2, this.largura * 1.6);
        fill(h, s * 0.5, 100, 50);
        ellipse(this.x, this.y, pulso, pulso);
    }
}


// ======================================================================
// ## CLASSES DO JOGADOR E POWER-UPS
// ======================================================================

class Nave { 
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.largura = 50;
        this.altura = 50;
        this.corBase = 120;
        this.vidas = 5; 
    }

    mostrar() {
        let invulneravel = millis() < tempoUltimaPerdaVida + intervaloInvulneravel;

        if (invulneravel && floor(millis() / 100) % 2 === 0) {
            return; // Pisca a nave quando invulnerável
        }

        noStroke();
        let topoY = this.y - this.altura * 0.4;
        let baseMeioY = this.y + this.altura * 0.5;
        let lateralX = this.largura / 2;
        let centroY = this.y + 5;

        // Desenho da Nave do Jogador (Verde/Ciano)
        fill(this.corBase, 90, 60);
        triangle(this.x, topoY, this.x + lateralX, baseMeioY, this.x, centroY + 10);
        fill(this.corBase, 90, 75);
        triangle(this.x, topoY, this.x - lateralX, baseMeioY, this.x, centroY + 10);
        fill(this.corBase, 80, 95);
        triangle(this.x - lateralX / 4, topoY + 10, this.x + lateralX / 4, topoY + 10, this.x, topoY - 5);
        fill(200, 50, 90);
        ellipse(this.x, topoY + 10, 10, 10);

        // Propulsão
        let f = map(sin(frameCount * 0.5), -1, 1, 10, 25);
        fill(40, 100, 100);
        triangle(this.x - lateralX / 3, baseMeioY, this.x + lateralX / 3, baseMeioY, this.x, baseMeioY + f);
    }

    mover() {
        if (keyIsDown(LEFT_ARROW) && this.x > this.largura / 2) {
            this.x -= naveVelocidade;
        }

        if (keyIsDown(RIGHT_ARROW) && this.x < width - this.largura / 2) {
            this.x += naveVelocidade;
        }
    }

    atirar() {
        let currentIntervalo = (tempoFimPowerUp > 0) ? intervaloTiroRapido : intervaloTiroBase;
        
        if (keyIsDown(32) && millis() > tempoUltimoTiro + currentIntervalo) {
            let pontaY = this.y - this.altura / 2;
            let offset = this.largura / 4;
            
            if (somTiro) {
                somTiro.play(); 
            }

            balas.push(new Bala(this.x - offset, pontaY));
            balas.push(new Bala(this.x + offset, pontaY));

            tempoUltimoTiro = millis();
        }
    }
}

class Bala { 
    constructor(x, y) {
        this.dano = (tempoFimPowerUp > 0) ? 2 : 1; 
        this.x = x;
        this.y = y;
        this.raio = 3;
        this.cor = color(25, 100, 100); 
    }

    mover() {
        this.y += balaVelocidade;
    }

    mostrar() {
        noStroke();
        let brilhoRaio = map(sin(frameCount * 0.3), -1, 1, this.raio * 1.5, this.raio * 2.5);
        fill(this.cor, 50);
        ellipse(this.x, this.y + 5, brilhoRaio, brilhoRaio * 3);
        fill(0, 0, 100);
        ellipse(this.x, this.y, this.raio * 2, this.raio * 2);
    }
}

class PowerUp { 
    constructor(x, y) {
        let tipos = ['RAPIDO', 'ESCUDO']; 
        this.tipo = random(tipos);
        this.x = x;
        this.y = y;
        this.raio = 15;
        
        if (this.tipo === 'RAPIDO') {
            this.cor = color(60, 100, 100); 
        } else if (this.tipo === 'ESCUDO') {
            this.cor = color(120, 100, 100); 
        } 
    }

    mover() {
        this.y += powerUpVelocidade;
    }

    mostrar() {
        fill(this.cor);
        noStroke();
        ellipse(this.x, this.y, this.raio * 2, this.raio * 2);

        let pulso = map(sin(frameCount * 0.1), -1, 1, this.raio * 1.5, this.raio * 2.5);
        fill(this.cor, 50);
        ellipse(this.x, this.y, pulso, pulso);
    }
}

// ======================================================================
// ## CLASSES DE AMBIENTE
// ======================================================================

class Estrela { 
    constructor() {
        this.x = random(width);
        this.y = random(height);
        this.raio = random(0.5, 2.5);
        this.vel = this.raio * 0.5 * velocidadeFundo;
    }
    mover() {
        this.y += this.vel;
        if (this.y > height) {
            this.y = 0;
            this.x = random(width);
        }
    }
    mostrar() {
        fill(0, 0, 100, 100); 
        noStroke();
        ellipse(this.x, this.y, this.raio, this.raio);
    }
}


// ======================================================================
// ## FUNÇÕES PRINCIPAIS DO P5.JS
// ======================================================================

function preload() {
    // Certifique-se de que os arquivos de som estão na mesma pasta do seu sketch.
    // Você também precisa adicionar a tag <script src="p5.sound.js"></script> no seu HTML.
    somTiro = loadSound('laser-381976.mp3');
    somExplosao = loadSound('explosion-fx-343683.mp3'); // NOVO: Carrega o som de explosão
}

function setup() {
    createCanvas(600, 800);
    colorMode(HSB, 360, 100, 100);
    gerenciadorFases = new GerenciadorFases();
    nave = new Nave(width / 2, height - 60);

    for (let i = 0; i < numEstrelas; i++) {
        estrelas.push(new Estrela());
    }
}

function draw() {
    background(240, 20, 10);

    for (let estrela of estrelas) {
        estrela.mover();
        estrela.mostrar();
    }

    if (jogoAtivo) {
        // Atualizações de Estado
        gerenciarBalas();
        gerenciarPowerUps();
        gerenciarObstaculos(); 
        gerenciarInimigos();

        verificarColisoes();
        verificarDanoNave();

        // Ações e Desenho do Jogador
        nave.mover();
        nave.atirar();
        nave.mostrar();
        
        // Lógica do Jogo
        if (pontuacao >= gerenciadorFases.pontosProximaFase) {
            gerenciadorFases.avancarFase();
        }

        gerenciadorFases.gerenciarSpawn(); 
        gerenciarPowerUpEfeito();

        // UI
        exibirVidas();
        exibirPontuacao();
        exibirFaseAtual();
        gerenciadorFases.desenharMensagemFase();

    } else {
        exibirGameOver();
    }
}


// ======================================================================
// ## LÓGICA DE GERENCIAMENTO E COLISÃO
// ======================================================================

function spawnInimigo() {
    let novoInimigo = gerenciadorFases.obterTipoInimigo();
    if (novoInimigo) { 
        inimigos.push(novoInimigo);
    }
}

function spawnObstaculoEspinho() {
    const obsLargura = 100;
    const obsAltura = 50;
    obstaculos.push(new ObstaculoEspinho(obsLargura, obsAltura));
}

function gerenciarObstaculos() {
    for (let i = obstaculos.length - 1; i >= 0; i--) {
        obstaculos[i].mover();
        obstaculos[i].mostrar();

        if (obstaculos[i].y > height + obstaculos[i].altura) {
            obstaculos.splice(i, 1);
        }
    }
}

function gerenciarBalas() {
    // Balas da Nave (loop reverso para remoção segura)
    for (let i = balas.length - 1; i >= 0; i--) {
        balas[i].mover();
        balas[i].mostrar();

        if (balas[i].y < 0) {
            balas.splice(i, 1);
        }
    }
    
    // Balas Inimigas (loop reverso para remoção segura)
    for (let i = inimigoBalas.length - 1; i >= 0; i--) {
        inimigoBalas[i].mover();
        inimigoBalas[i].mostrar();

        if (inimigoBalas[i].y > height || inimigoBalas[i].x < 0 || inimigoBalas[i].x > width) {
            inimigoBalas.splice(i, 1);
        }
    }
}

function gerenciarInimigos() {
    for (let i = inimigos.length - 1; i >= 0; i--) {
        inimigos[i].mover();
        inimigos[i].mostrar();

        if (inimigos[i].y > height + inimigos[i].altura) {
            // Penalidade por deixar inimigo escapar (exceto bônus)
            if (!(inimigos[i] instanceof InimigoBonus) && millis() > tempoUltimaPerdaVida + intervaloInvulneravel) {
                nave.perderVida(); 
            }
            inimigos.splice(i, 1);
        }
    }
}

function verificarColisoes() {
    // Colisão Bala-Inimigo (NAVE vs INIMIGO)
    for (let i = balas.length - 1; i >= 0; i--) {
        let bala = balas[i];
        let balaRemovida = false; 

        for (let j = inimigos.length - 1; j >= 0; j--) {
            let inimigo = inimigos[j];

            // Colisão de Retângulo (usando center mode)
            if (
                bala.x - bala.raio < inimigo.x + inimigo.largura / 2 &&
                bala.x + bala.raio > inimigo.x - inimigo.largura / 2 &&
                bala.y - bala.raio < inimigo.y + inimigo.altura / 2 &&
                bala.y + bala.raio > inimigo.y - inimigo.altura / 2
            ) {
                balas.splice(i, 1);
                balaRemovida = true;
                
                if (inimigo.levarDano(bala.dano)) { 
                    // NOVO: Toca o som de explosão
                    if (somExplosao) { 
                        somExplosao.play();
                    }
                    pontuacao += inimigo.pontos;
                    
                    if (!(inimigo instanceof InimigoBonus) && random() < chanceSpawnPowerUp) {
                        powerUps.push(new PowerUp(inimigo.x, inimigo.y));
                    }
                    
                    inimigos.splice(j, 1);
                }
                
                break;
            }
        }
        if (balaRemovida) continue;
    }
}

function verificarDanoNave() {
    const invulneravel = millis() < tempoUltimaPerdaVida + intervaloInvulneravel;

    if (!invulneravel) {
        
        // 1. Colisão Obstáculo-Nave
        for (let i = obstaculos.length - 1; i >= 0; i--) {
            let obstaculo = obstaculos[i];
            let larguraMax = obstaculo.largura / 2 + nave.largura / 2;
            let alturaMax = obstaculo.altura / 2 + nave.altura / 2;

            if (abs(nave.x - obstaculo.x) < larguraMax && abs(nave.y - obstaculo.y) < alturaMax) {
                aplicarPenalidade();
                obstaculos.splice(i, 1);
                return; 
            }
        }

        // 2. Colisão Inimigo-Nave
        for (let i = inimigos.length - 1; i >= 0; i--) {
            let inimigo = inimigos[i];
            let larguraMax = inimigo.largura / 2 + nave.largura / 2;
            let alturaMax = inimigo.altura / 2 + nave.altura / 2;

            if (abs(nave.x - inimigo.x) < larguraMax && abs(nave.y - inimigo.y) < alturaMax) {
                aplicarPenalidade();
                inimigos.splice(i, 1);
                return; 
            }
        }

        // 3. Colisão Bala Inimiga-Nave
        for (let i = inimigoBalas.length - 1; i >= 0; i--) {
            let balaInimiga = inimigoBalas[i];
            let d = dist(nave.x, nave.y, balaInimiga.x, balaInimiga.y);

            if (d < nave.largura / 2 + balaInimiga.raio) {
                aplicarPenalidade();
                inimigoBalas.splice(i, 1);
                return; 
            }
        }
    }

    // 4. Colisão Power-Up-Nave
    for (let i = powerUps.length - 1; i >= 0; i--) {
        let p = powerUps[i];
        let d = dist(nave.x, nave.y, p.x, p.y);

        if (d < nave.largura / 2 + p.raio) {
            aplicarPowerUp(p.tipo); 
            powerUps.splice(i, 1);
            break; 
        }
    }
}

function aplicarPowerUp(tipo) {
    if (tipo === 'RAPIDO') {
        tempoFimPowerUp = millis() + duracaoPowerUp;
    } else if (tipo === 'ESCUDO') {
        nave.vidas = min(nave.vidas + 1, 5); 
    }
}

function aplicarPenalidade() {
    nave.perderVida(); 
    // Reseta efeitos de power-up temporários
    intervaloTiroBase = 250;
    tempoFimPowerUp = 0;
}


// ======================================================================
// ## FUNÇÕES DE UI E REINICIALIZAÇÃO
// ======================================================================

function perderVida() { 
    nave.vidas--; 
    tempoUltimaPerdaVida = millis();

    if (nave.vidas <= 0) { 
        jogoAtivo = false;
    }
}

Nave.prototype.perderVida = function() {
    this.vidas--;
    tempoUltimaPerdaVida = millis();

    if (this.vidas <= 0) {
        jogoAtivo = false;
    }
}


function gerenciarPowerUps() { 
    for (let i = powerUps.length - 1; i >= 0; i--) {
        powerUps[i].mover();
        powerUps[i].mostrar();

        if (powerUps[i].y > height + 20) {
            powerUps.splice(i, 1);
        }
    }
}

function gerenciarPowerUpEfeito() { 
    if (tempoFimPowerUp > 0 && millis() > tempoFimPowerUp) {
        intervaloTiroBase = 250;
        tempoFimPowerUp = 0;
    }

    if (tempoFimPowerUp > 0) {
        fill(60, 100, 100);
        textSize(18);
        textAlign(CENTER);
        let tempoRestante = ceil((tempoFimPowerUp - millis()) / 1000);
        text(`TIRO RÁPIDO! (${tempoRestante}s)`, width / 2, 30);
    }
}

function exibirVidas() { 
    fill(0, 0, 100);
    textSize(18);
    textAlign(LEFT);
    text('Vidas: ' + nave.vidas, 10, 30); 

    if (millis() < tempoUltimaPerdaVida + intervaloInvulneravel) {
        fill(250, 80, 100);
        text('Invulnerável!', 10, 55);
    }
}

function exibirPontuacao() { 
    fill(0, 0, 100);
    textSize(18);
    textAlign(RIGHT);
    text('Pontos: ' + pontuacao, width - 10, 30);
}

function exibirFaseAtual() {
    fill(0, 0, 100);
    textSize(18);
    textAlign(LEFT);
    text('Fase: ' + gerenciadorFases.faseAtual, 10, height - 10);
}

function exibirGameOver() { 
    background(240, 20, 10);
    for (let estrela of estrelas) {
        estrela.mover();
        estrela.mostrar();
    }

    fill(0, 0, 100);
    textSize(64);
    textAlign(CENTER, CENTER);
    text('GAME OVER', width / 2, height / 2);
    textSize(24);
    text('Pontuação Final: ' + pontuacao, width / 2, height / 2 + 50);
    textSize(18);
    text('Pressione ENTER para Recomeçar', width / 2, height / 2 + 90);
}

function keyReleased() { 
    if (keyCode === ENTER && !jogoAtivo) {
        reiniciarJogo();
    }
}

function reiniciarJogo() {        
    pontuacao = 0;

    gerenciadorFases = new GerenciadorFases();

    inimigos = [];
    balas = []; 
    inimigoBalas = [];
    powerUps = [];
    obstaculos = []; 

    tempoUltimaPerdaVida = 0;
    tempoUltimoTiro = 0;
    tempoFimPowerUp = 0;

    nave = new Nave(width / 2, height - 60);
    jogoAtivo = true;
}

function keyPressed() {
    // Mantida vazia. O movimento usa keyIsDown no draw.
}