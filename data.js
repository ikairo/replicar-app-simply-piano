// Notación: nota+nota duración ^dedo. Duraciones: // semicorchea, / corchea, /. corchea con puntillo,
// (nada) negra, . negra con puntillo, - blanca, -. blanca con puntillo, -- redonda. r = silencio. | = compás.
const bar = (n, s) => Array(n).fill(s).join(' | ');
const prel = [['C4','E4','G4','C5','E5'],['C4','D4','A4','D5','F5'],['B3','D4','G4','D5','F5'],['C4','E4','G4','C5','E5'],['C4','E4','A4','E5','A5'],['C4','D4','F#4','A4','D5'],['B3','D4','G4','D5','G5'],['B3','C4','E4','G4','C5'],['A3','C4','E4','G4','C5'],['D3','A3','D4','F#4','C5'],['G3','B3','D4','G4','B4']];
const elR = 'E5// D#5// E5// B4// D5// C5// | A4/ r// C4// E4// A4// | B4/ r// E4// G#4// B4// | C5/ r// E4// E5// D#5// | E5// D#5// E5// B4// D5// C5// | A4/ r// C4// E4// A4// | B4/ r// E4// C5// B4//';
const la = 'A2// E3// A3// r/.', mi = 'E2// E3// G#3// r/.', elL = `r. | ${la} | ${mi} | ${la} | r. | ${la} | ${mi}`;
const grR = 'A4/ B4/ C5/ D5/ E5/ C5/ E5 | D#5/ B4/ D#5 D5/ Bb4/ D5 | A4/ B4/ C5/ D5/ E5/ C5/ E5/ A5/ | G5/ E5/ C5/ E5/ G5-';
const grL = 'A2 E3 A2 E3 | B2 F#3 Bb2 F3 | A2 E3 A2 E3 | C3 G3 C3 G3';
const gyR = 'r F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4-. | F#4-. | r-. | r-. | r-.', gyL = 'G2 B3+D4- | D2 A3+C#4-';
// Versiones de una mano (r1): sin introducción ni esperas largas, o con el bajo dentro del arpegio
const gyR1 = 'r F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4-. | F#4-. | r-.';
const prel1 = [...prel.slice(0,9), ['D4','A4','C5','D5','F#5'], ['G4','B4','D5','G5','B5']];

const SONGS = [
 {id:'corderito',t:'María tenía un corderito',c:'Tradicional',n:1,beats:4,bpm:92,
  r:'E4 D4 C4 D4 | E4 E4 E4- | D4 D4 D4- | E4 G4 G4- | E4 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4--',
  l:'C3-- | C3-- | G3-- | C3-- | C3-- | C3-- | G3-- | C3--'},
 {id:'alegria',t:'Himno de la alegría',c:'L. van Beethoven',n:1,beats:4,bpm:100,
  r:'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4. D4/ D4- | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4. C4/ C4- | D4 D4 E4 C4 | D4 E4/ F4/ E4 C4 | D4 E4/ F4/ E4 D4 | C4 D4 G3- | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4. C4/ C4-',
  l:'C3-- | G3-- | C3-- | G3-- | C3-- | G3-- | C3-- | G3- C3- | G3-- | G3- C3- | G3-- | C3- G2- | C3-- | G3-- | C3-- | G3- C3-'},
 {id:'martinillo',t:'Martinillo',c:'Tradicional francesa',n:1,beats:4,bpm:104,
  r:'C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4- | E4 F4 G4- | G4/ A4/ G4/ F4/ E4 C4 | G4/ A4/ G4/ F4/ E4 C4 | C4 G3 C4- | C4 G3 C4-',
  l:bar(8,'C3- G3-')},
 {id:'estrellita',t:'Estrellita',c:'Tradicional francesa',n:1,beats:4,bpm:96,
  r:'C4 C4 G4 G4 | A4 A4 G4- | F4 F4 E4 E4 | D4 D4 C4- | G4 G4 F4 F4 | E4 E4 D4- | G4 G4 F4 F4 | E4 E4 D4- | C4 C4 G4 G4 | A4 A4 G4- | F4 F4 E4 E4 | D4 D4 C4-',
  l:'C3- E3- | F3- E3- | D3- C3- | G3- C3- | C3- D3- | C3- G3- | C3- D3- | C3- G3- | C3- E3- | F3- E3- | D3- C3- | G3- C3-'},
 {id:'cumple',t:'Cumpleaños feliz',c:'Hermanas Hill',n:2,beats:3,pick:1,bpm:96,
  r:'G4/ G4/ | A4 G4 C5 | B4- G4/ G4/ | A4 G4 D5 | C5- G4/ G4/ | G5 E5 C5 | B4 A4 F5/ F5/ | E5 C5 D5 | C5-.',
  l:'r | C3-. | G3-. | G3-. | C3-. | C3-. | F3-. | C3- G3 | C3-.'},
 {id:'santos',t:'Cuando los santos van marchando',c:'Espiritual tradicional',n:2,beats:4,bpm:132,
  r:'r C4 E4 F4 | G4-- | r C4 E4 F4 | G4-- | r C4 E4 F4 | G4- E4- | C4- E4- | D4-- | r E4 E4 D4 | C4-. C4 | E4- G4 G4 | F4- E4 F4 | G4- E4- | C4- D4- | C4--',
  l:'r-- | C3- G3- | C3- G3- | C3- G3- | C3- G3- | C3- G3- | C3- C3- | G2- G3- | G3-- | C3- C3- | C3- E3- | F3-- | C3- G3- | G3-- | C3--'},
 {id:'navidad',t:'Jingle Bells (estribillo)',c:'J. Pierpont',n:2,beats:4,bpm:144,
  r:'E4 E4 E4- | E4 E4 E4- | E4 G4 C4. D4/ | E4-- | F4 F4 F4. F4/ | F4 E4 E4 E4/ E4/ | E4 D4 D4 E4 | D4- G4- | E4 E4 E4- | E4 E4 E4- | E4 G4 C4. D4/ | E4-- | F4 F4 F4. F4/ | F4 E4 E4 E4/ E4/ | G4 G4 F4 D4 | C4--',
  l:'C3- G3- | C3- G3- | C3- G3- | C3- G3- | F3- C3- | C3- G3- | D3- A3- | G2- G3- | C3- G3- | C3- G3- | C3- G3- | C3- G3- | F3- C3- | C3- G3- | G3- G2- | C3--'},
 {id:'noche',t:'Noche de paz',c:'F. X. Gruber',n:2,beats:3,bpm:88,
  r:'G4. A4/ G4 | E4-. | G4. A4/ G4 | E4-. | D5- D5 | B4-. | C5- C5 | G4-. | A4- A4 | C5. B4/ A4 | G4. A4/ G4 | E4-. | A4- A4 | C5. B4/ A4 | G4. A4/ G4 | E4-. | D5- D5 | F5. D5/ B4 | C5-. | E5-. | C5 G4 E4 | G4. F4/ D4 | C4-. | r-.',
  l:'C3+G3-. | C3+G3-. | C3+G3-. | C3+G3-. | G2+D3-. | G2+D3-. | C3+G3-. | C3+G3-. | F3-. | F3-. | C3+G3-. | C3+G3-. | F3-. | F3-. | C3+G3-. | C3+G3-. | G2+D3-. | G2+D3-. | C3+G3-. | C3+G3-. | C3+G3-. | G2+D3-. | C3-. | C3-.'},
 {id:'gracia',t:'Sublime gracia',c:'Himno tradicional',n:2,beats:3,pick:1,bpm:84,
  r:'G4 | C5- E5/ C5/ | E5- D5 | C5- A4 | G4- G4 | C5- E5/ C5/ | E5- D5 | G5-. | r- E5 | G5- E5/ C5/ | E5- D5 | C5- A4 | G4- G4 | C5- E5/ C5/ | E5- D5 | C5-.',
  l:'r | C3+G3-. | C3+G3-. | F3-. | C3+G3-. | C3+G3-. | C3+G3-. | G2+D3-. | G2+D3-. | C3+G3-. | C3+G3-. | F3-. | C3+G3-. | C3+G3-. | G2+D3-. | C3+G3-.'},
 {id:'canon',t:'Canon',c:'J. Pachelbel, en do mayor',n:3,beats:4,bpm:92,
  r:'E5- D5- | C5- B4- | A4- G4- | A4- B4- | C5+E5- B4+D5- | A4+C5- G4+B4- | F4+A4- E4+G4- | F4+A4- G4+B4- | C5 E5 B4 D5 | A4 C5 G4 B4 | F4 A4 E4 G4 | F4 A4 G4 B4 | C5+E5--',
  l:bar(3,'C3- G3- | A3- E3- | F3- C3- | F3- G3-')+' | C3--'},
 {id:'greensleeves',t:'Greensleeves',c:'Anónimo inglés, s. XVI',n:3,beats:3,pick:1,bpm:116,
  r:'A4 | C5- D5 | E5. F#5/ E5 | D5- B4 | G4. A4/ B4 | C5- A4 | A4. G#4/ A4 | B4- G#4 | E4- A4 | C5- D5 | E5. F#5/ E5 | D5- B4 | G4. A4/ B4 | C5. B4/ A4 | G#4. F#4/ G#4 | A4-. | r-. | G5-. | G5. F#5/ E5 | D5- B4 | G4. A4/ B4 | C5- A4 | A4. G#4/ A4 | B4- G#4 | E4-. | G5-. | G5. F#5/ E5 | D5- B4 | G4. A4/ B4 | C5. B4/ A4 | G#4. F#4/ G#4 | A4-.',
  l:'r | A2+E3-. | C3+G3-. | G2+D3-. | E3+B3-. | A2+E3-. | A2+E3-. | E3+B3-. | E3+B3-. | A2+E3-. | C3+G3-. | G2+D3-. | E3+B3-. | A2+E3-. | E3+B3-. | A2+E3-. | A2-. | C3+G3-. | C3+G3-. | G2+D3-. | E3+B3-. | A2+E3-. | A2+E3-. | E3+B3-. | E3+B3-. | C3+G3-. | C3+G3-. | G2+D3-. | E3+B3-. | A2+E3-. | E3+B3-. | A2+E3-.'},
 {id:'montana',t:'En la gruta del rey de la montaña',c:'E. Grieg, en la menor',n:3,beats:4,bpm:112,
  r:`${grR} | ${grR} | A4--`,l:`${grL} | ${grL} | A2--`},
 {id:'minueto',t:'Minueto en sol',c:'C. Petzold',n:3,beats:3,bpm:108,
  r:'D5 G4/ A4/ B4/ C5/ | D5 G4 G4 | E5 C5/ D5/ E5/ F#5/ | G5 G4 G4 | C5 D5/ C5/ B4/ A4/ | B4 C5/ B4/ A4/ G4/ | F#4 G4/ A4/ B4/ G4/ | A4-. | D5 G4/ A4/ B4/ C5/ | D5 G4 G4 | E5 C5/ D5/ E5/ F#5/ | G5 G4 G4 | C5 D5/ C5/ B4/ A4/ | B4 C5/ B4/ A4/ G4/ | A4 B4/ A4/ G4/ F#4/ | G4-.',
  l:'G3- A3 | B3-. | C4-. | B3-. | A3-. | G3-. | D4 B3 G3 | D4 D3/ C4/ B3/ A3/ | B3- A3 | G3 B3 G3 | C4-. | B3 C4/ B3/ A3/ G3/ | A3- F#3 | G3- B3 | C4 D4 D3 | G3- G2'},
 {id:'elisa',t:'Para Elisa (tema)',c:'L. van Beethoven',n:4,beats:1.5,sig:'3/8',pick:.5,bpm:60,
  r:`E5// D#5// | ${elR} | A4/ r// B4// C5// D5// | E5/. G4// F5// E5// | D5/. F4// E5// D5// | C5/. E4// D5// C5// | B4/ r// E4// E5// D#5// | ${elR} | A4.`,
  l:`r/ | ${elL} | ${la} | C3// G3// C4// r/. | G2// G3// B3// r/. | ${la} | E2// E3// r | ${elL} | ${la}`},
 {id:'gymno',t:'Gymnopédie n.º 1 (inicio)',c:'E. Satie',n:4,beats:3,bpm:76,
  r1:`${gyR1} | ${gyR1}`,r:`${bar(4,'r-.')} | ${gyR} | ${gyR}`,l:bar(10,gyL)},
 {id:'preludio',t:'Preludio en do (11 compases)',c:'J. S. Bach',n:4,beats:4,bpm:66,
  r1:prel1.map(a=>{const x=[0,1,2,3,4,2,3,4].map(i=>a[i]+'//').join(' ');return x+' '+x}).join(' | '),
  r:prel.map(([a,b,c,d,e])=>{const x=`r/ ${c}// ${d}// ${e}// ${c}// ${d}// ${e}//`;return x+' '+x}).join(' | '),
  l:prel.map(([a,b])=>`${a}// ${b}// r. ${a}// ${b}// r.`).join(' | ')}
];

const UNITS = [
 {t:'Primeras notas',d:'Mano derecha, cinco dedos, cinco teclas',ls:[
  {id:'u1a',t:'Encuentra el do',bpm:72,d:'El do está justo a la izquierda de cada grupo de dos teclas negras. Pon el pulgar (dedo 1) en el do central.',r:'C4^1 C4^1 C4-^1 | C4^1 C4^1 C4-^1 | C4-^1 C4-^1 | C4--^1'},
  {id:'u1b',t:'Do, re, mi',bpm:76,d:'Pulgar en do, índice en re, medio en mi. Un dedo para cada tecla, sin mover la mano.',r:'C4^1 D4^2 E4-^3 | E4^3 D4^2 C4-^1 | C4^1 D4^2 E4^3 D4^2 | C4--^1'},
  {id:'u1c',t:'Fa y sol',bpm:80,d:'Suma el anular en fa y el meñique en sol. Ya tienes la posición de cinco dedos.',r:'C4^1 D4^2 E4^3 F4^4 | G4-^5 G4-^5 | G4^5 F4^4 E4^3 D4^2 | C4--^1'},
  {id:'u1d',t:'Tu primera melodía',bpm:88,d:'Una frase completa con las cinco notas. Los números sobre las notas son los dedos.',r:'E4^3 E4^3 F4^4 G4^5 | G4^5 F4^4 E4^3 D4^2 | C4^1 C4^1 D4^2 E4^3 | D4-^2 C4-^1'}]},
 {t:'El pulso',d:'Cuánto dura cada nota',ls:[
  {id:'u2a',t:'Negras y blancas',bpm:80,d:'La negra dura un tiempo. La blanca, con la cabeza hueca, dura dos. Prueba el modo Con ritmo.',r:'G4 G4 E4- | G4 G4 E4- | F4 F4 D4- | E4 D4 C4-'},
  {id:'u2b',t:'Redondas y silencios',bpm:84,d:'La redonda llena los cuatro tiempos. En un silencio, levanta la mano y sigue contando.',r:'C4-- | E4 r E4 r | G4-- | F4 r D4 r | C4--'},
  {id:'u2c',t:'Corcheas',bpm:76,d:'Dos corcheas caben en un tiempo. Cuenta «un-y, dos-y» para repartirlas igual.',r:'C4/ D4/ E4 C4/ D4/ E4 | E4/ F4/ G4 E4/ F4/ G4 | G4/ F4/ E4/ D4/ C4-'},
  {id:'u2d',t:'Compás de tres',beats:3,bpm:100,d:'En 3/4 cada compás tiene tres tiempos, como un vals: fuerte, suave, suave.',r:'C4 E4 E4 | D4 F4 F4 | E4 G4 G4 | F4-. | G4 E4 E4 | F4 D4 D4 | E4 D4 D4 | C4-.'}]},
 {t:'Mano izquierda',d:'La clave de fa y las dos manos',ls:[
  {id:'u3a',t:'Cinco dedos a la izquierda',bpm:76,d:'Ahora el meñique (5) va en el do grave y el pulgar (1) en el sol. Se lee en clave de fa.',l:'C3^5 D3^4 E3^3 F3^2 | G3-^1 G3-^1 | G3^1 F3^2 E3^3 D3^4 | C3--^5'},
  {id:'u3b',t:'Saltos do-sol',bpm:84,d:'Do y sol acompañan media canción popular. Alterna meñique y pulgar sin mirar.',l:'C3^5 G3^1 C3^5 G3^1 | C3-^5 G3-^1 | C3^5 E3^3 G3^1 E3^3 | C3--^5'},
  {id:'u3c',t:'Una mano y luego la otra',bpm:80,d:'La derecha pregunta y la izquierda responde.',r:'C4 D4 E4- | r-- | E4 F4 G4- | r-- | C4--',l:'r-- | C3 D3 E3- | r-- | E3 F3 G3- | C3--'},
  {id:'u3d',t:'Las dos a la vez',bpm:72,d:'La izquierda sostiene mientras la derecha canta. Practica cada mano sola en Ajustes si lo necesitas.',r:'E4 D4 C4 D4 | E4 E4 E4- | D4 E4 D4- | C4--',l:'C3-- | C3-- | G3-- | C3--'}]},
 {t:'Acordes',d:'Tres notas al mismo tiempo',ls:[
  {id:'u4a',t:'Do mayor',bpm:72,d:'Do, mi y sol juntos, con los dedos 1, 3 y 5. Deja caer el peso del brazo de una vez.',r:'C4 E4 G4- | C4+E4+G4-- | C4 E4 G4- | C4+E4+G4--'},
  {id:'u4b',t:'Fa y sol mayor',bpm:72,d:'La misma forma de la mano, desplazada. Fa-la-do y sol-si-re.',r:'F4 A4 C5- | F4+A4+C5-- | G4 B4 D5- | G4+B4+D5--'},
  {id:'u4c',t:'La vuelta de cuatro acordes',bpm:80,d:'Do, sol, la menor y fa: la progresión más usada del pop. La izquierda toca la nota más grave.',r:'C4+E4+G4-- | B3+D4+G4-- | C4+E4+A4-- | C4+F4+A4-- | C4+E4+G4--',l:'C3-- | G2-- | A2-- | F2-- | C3--'},
  {id:'u4d',t:'Acordes rotos',bpm:84,d:'Las notas del acorde una por una, en corcheas parejas.',r:'C4/ E4/ G4/ E4/ C4/ E4/ G4/ E4/ | C4/ F4/ A4/ F4/ C4/ F4/ A4/ F4/ | B3/ D4/ G4/ D4/ B3/ D4/ G4/ D4/ | C4+E4+G4--'}]},
 {t:'Teclas negras',d:'Sostenidos, bemoles y tonalidades',ls:[
  {id:'u5a',t:'Fa sostenido',bpm:76,d:'El signo ♯ sube la nota medio tono: toca la negra que está a la derecha del fa.',r:'E4 F#4 G4- | G4 F#4 E4- | D4 E4 F#4 G4 | G4--'},
  {id:'u5b',t:'Si bemol',bpm:76,d:'El signo ♭ baja medio tono: la negra a la izquierda del si.',r:'F4 G4 A4 Bb4 | C5- Bb4- | A4 G4 A4 Bb4 | F4--'},
  {id:'u5c',t:'La menor',bpm:80,d:'El color oscuro. El sol sostenido empuja la melodía de vuelta al la.',r:'A4 B4 C5 B4 | A4 G#4 A4- | E4 G#4 B4 G#4 | A4--',l:'A2-- | E3- A2- | E3-- | A2--'}]},
 {t:'Escalas',d:'El paso del pulgar',ls:[
  {id:'u6a',t:'Escala de do',bpm:80,d:'Después del mi, pasa el pulgar por debajo de la mano y tócalo en fa. Al bajar, cruza el medio por encima.',r:'C4^1 D4^2 E4^3 F4^1 | G4^2 A4^3 B4^4 C5^5 | C5^5 B4^4 A4^3 G4^2 | F4^1 E4^3 D4^2 C4^1'},
  {id:'u6b',t:'Escala de sol',bpm:80,d:'Igual digitación, pero el fa es sostenido.',r:'G4^1 A4^2 B4^3 C5^1 | D5^2 E5^3 F#5^4 G5^5 | G5^5 F#5^4 E5^3 D5^2 | C5^1 B4^3 A4^2 G4^1'},
  {id:'u6c',t:'Movimiento contrario',bpm:69,d:'Las manos se separan y se reencuentran. Los dos pulgares arrancan en el do central.',r:'C4^1 D4^2 E4^3 F4^4 | G4-^5 F4^4 E4^3 | D4-^2 C4-^1',l:'C4^1 B3^2 A3^3 G3^4 | F3-^5 G3^4 A3^3 | B3-^2 C4-^1'}]}
];

const DUR = {'//':.25,'/':.5,'/.':.75,'':1,'.':1.5,'-':2,'-.':3,'--':4};
const PC = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function parseTrack(s, hand) {
  const notes = [], rests = [], bars = []; let t = 0, b0 = 0;
  for (const k of s.trim().split(/\s+/)) {
    if (k === '|') { bars.push(t - b0); b0 = t; continue; }
    const m = k.match(/^(r|[A-G][#b]?\d(?:\+[A-G][#b]?\d)*)(\/\/|\/\.|\/|--|-\.|-|\.)?(?:\^(\d))?$/);
    if (!m) throw Error('Nota no válida: ' + k);
    const d = DUR[m[2] || ''];
    if (m[1] === 'r') rests.push({t, d, hand});
    else for (const p of m[1].split('+')) {
      const acc = p[1] === '#' ? 1 : p[1] === 'b' ? -1 : 0, oct = +p.at(-1);
      notes.push({t, d, hand, acc, midi: 12*(oct+1)+PC[p[0]]+acc, step: oct*7+'CDEFGAB'.indexOf(p[0]), f: m[3]});
    }
    t += d;
  }
  bars.push(t - b0);
  return {notes, rests, bars, len: t};
}
function loadPiece(p, one) {
  if (one && p.r && p.l) p = {...p, r: p.r1 || p.r, l: undefined};
  const R = p.r && parseTrack(p.r,'R'), L = p.l && parseTrack(p.l,'L'), beats = p.beats || 4;
  const notes = [...(R?R.notes:[]), ...(L?L.notes:[])].sort((a,b)=>a.t-b.t||a.midi-b.midi);
  const len = Math.max(R?R.len:0, L?L.len:0), pick = p.pick || 0;
  return {...p, R, L, notes, rests:[...(R?R.rests:[]), ...(L?L.rests:[])], len, beats, pick, nbars: Math.ceil((len-pick)/beats-.001), sig: p.sig || beats+'/4'};
}
if (typeof module !== 'undefined') module.exports = {SONGS, UNITS, loadPiece};
