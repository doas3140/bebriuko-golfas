import {clubs,type ClubId} from '../course/clubs'

type Body='round'|'slim'|'tall'|'duck'|'wader'|'owl'|'raptor'
type Bill='short'|'seed'|'long'|'hook'|'flat'|'dagger'|'crossed'|'curve'
export type Look={
 back:string,wing:string,breast:string,belly:string,head:string,cap:string,cheek:string,
 beak:string,legs:string,tail:string,body:Body,bill:Bill,neck:number,leg:number,length:number,
 fork?:boolean,crest?:string,bars?:string,mask?:string,ring?:string,spots?:string,bib?:string
}
export type Bird={name:string,fact:string,look:Look}

const ink='#242638',snow='#fffaf0',cream='#ffe4b2',rust='#c16a39',nut='#885137',sand='#cc9968',
 red='#ec4034',orange='#ff892c',gold='#ffc333',lemon='#ffe545',olive='#8b9b40',pine='#106457',
 blue='#418ed9',navy='#253f69',grey='#8493a4',silver='#cad4db',rose='#ee9685',coal='#454452'
function species(name:string,fact:string,back:string,wing:string,breast:string,extra:Partial<Look>={}):Bird{
 const body=extra.body??'round',head=extra.head??back
 return {name,fact,look:{body,back,wing,breast,belly:breast,head,cap:head,cheek:head,tail:wing,
  beak:ink,legs:nut,bill:body==='duck'?'flat':body==='owl'||body==='raptor'?'hook':'short',
  neck:body==='tall'?21:body==='duck'?9:0,leg:body==='tall'?25:body==='wader'?19:9,
  length:body==='slim'?29:19,...extra}}
}
export const birds:Bird[]=[
 // Vilkės
 species('Liepsnelė','Oranžinė krūtinėlė išryškėja tik paaugus.',nut,'#a8734c','#f55726',{cheek:orange,belly:cream}),
 species('Didysis margasis genys','Kankorėžį įspraudžia į žievės plyšį ir išlukštena sėklas.',ink,ink,snow,{body:'slim',bars:snow,cheek:snow,belly:red,bill:'long',spots:snow}),
 species('Juodagalvė sniegena','Žiemą mielai lesa šermukšnių sėklas.',grey,ink,'#fc5853',{head:ink,cheek:red,bars:silver,bill:'seed'}),
 species('Naminė pelėda','Minkštos sparnų plunksnos padeda skristi beveik be garso.',nut,'#663d32',sand,{body:'owl',cheek:cream,spots:nut,beak:gold}),
 species('Bukutis','Medžio kamienu vikriai leidžiasi žemyn galva.',grey,'#57759a',sand,{mask:ink,cheek:snow,bill:'long',length:12}),
 species('Kėkštas','Rudenį slepia giles, o iš pamirštų gilių gali išaugti ąžuolai.',sand,ink,'#e1ad8c',{bars:blue,bib:ink,cap:cream,body:'slim'}),
 species('Juodasis gandras','Lizdui renkasi senus medžius ramiuose miškuose.',pine,ink,ink,{body:'tall',belly:snow,bill:'dagger',beak:red,legs:red,ring:red}),
 species('Kuoduotoji zylė','Smailų kuodelį gali pakelti ir priglausti.',sand,nut,cream,{crest:coal,cheek:snow,bib:ink,mask:coal}),
 species('Eglinis kryžiasnapis','Susikryžiavusiais snapo galais praskleidžia kankorėžio žvynus.',red,coal,'#f66039',{bill:'crossed',belly:orange}),
 species('Paprastasis suopis','Sukdamas ratus kyla aukštyn su šilto oro srovėmis.',nut,'#593939',cream,{body:'raptor',spots:nut,legs:gold,beak:gold,bib:nut}),
 species('Paprastasis nykštukas','Sveria vos kelis gramus, o viršugalvį puošia ryški juostelė.',olive,olive,cream,{cap:gold,bars:snow,length:12,ring:snow}),
 species('Žalioji meleta','Skruzdėles iš jų takų ištraukia ilgu lipniu liežuviu.',olive,'#547738','#d4df76',{cap:red,mask:ink,bill:'long',body:'slim'}),
 species('Svirbelis','Kai kurių sparno plunksnų galiukai primena raudono vaško lašelius.',sand,coal,'#e4b898',{crest:sand,mask:ink,bib:ink,bars:lemon,tail:gold}),
 species('Kranklys','Skrisdamas kartais apsiverčia aukštyn kojomis.',coal,ink,coal,{body:'raptor',beak:ink,head:ink,length:27}),
 species('Ilgauodegė zylė','Lizdo sieneles sutvirtina voratinkliais.',rose,ink,snow,{head:snow,length:39,bars:snow}),
 species('Didysis apuokas','Virš akių kyšantys kuokšteliai yra plunksnos, o ausys slepiasi po jomis.',rust,nut,sand,{body:'owl',crest:nut,ring:orange,spots:ink,cheek:cream}),
 species('Paprastasis kikilis','Skrendant ant sparnų išryškėja dvi baltos juostelės.',rust,ink,rose,{head:grey,cheek:rose,bars:snow,bill:'seed'}),
 species('Juodoji meleta','Jos iškaltuose uoksuose vėliau įsikuria ir kiti paukščiai.',ink,coal,ink,{cap:red,bill:'long',beak:cream,body:'slim',ring:snow}),
 // Europos centras
 species('Tulžys','Pamatęs žuvelę, neria į vandenį snapu pirmyn.',blue,'#0071a3',orange,{cap:'#13bfcc',cheek:rust,bib:snow,bill:'dagger',length:10,legs:red}),
 species('Baltasis gandras','Susitikę lizde poros nariai pasisveikina kalendami snapais.',snow,ink,snow,{body:'tall',bill:'dagger',legs:red,beak:red}),
 species('Mėlynoji zylė','Ieškodama maisto gali kabėti ant šakelės žemyn galva.',olive,blue,lemon,{head:snow,cap:blue,mask:navy,bars:snow,bib:navy}),
 species('Didžioji antis','Patino galva saulėje žvilga žaliai.',grey,coal,nut,{body:'duck',head:pine,bib:snow,belly:silver,bars:blue,beak:gold,legs:orange}),
 species('Kukutis','Išskleistas kuodas primena mažą vėduoklę.',sand,ink,sand,{bill:'curve',crest:orange,bars:snow,body:'slim',head:'#ed9958'}),
 species('Pilkoji gervė','Šokdama pašoka į orą ir išskleidžia sparnus.',grey,coal,silver,{head:ink,cap:red,cheek:snow,body:'tall',bill:'long',beak:sand,legs:ink,bib:ink}),
 species('Geltonoji starta','Giedoti patinėlis dažnai nutupia ant krūmo viršūnės.',rust,nut,lemon,{head:lemon,spots:rust,bill:'seed',bars:sand}),
 species('Ausuotasis kragas','Mažus dryžuotus jauniklius tėvai plukdo ant nugaros.',nut,coal,snow,{body:'duck',head:rust,cheek:snow,crest:ink,bill:'long',beak:rose,neck:16}),
 species('Volungė','Jos švilpavimą lengviau išgirsti nei ją pastebėti tarp lapų.',lemon,ink,lemon,{body:'slim',mask:ink,beak:red,bars:gold}),
 species('Paprastoji pempė','Gindama lizdą ore suka staigius vingius.',pine,'#224c54',snow,{body:'wader',crest:ink,head:ink,cheek:snow,bib:ink,legs:rose}),
 species('Dagilis','Plonu snapu išgraibo usnių sėklas.',sand,ink,cream,{head:snow,cap:ink,cheek:red,bars:lemon,beak:cream}),
 species('Gulbė nebylė','Skrendant girdėti ritmingas sparnų švilpesys.',snow,'#e1ebff',snow,{body:'duck',neck:23,beak:orange,mask:ink,legs:ink}),
 species('Ūsuotoji zylė','Žiemą daugiausia lesa nendrių sėklas.',sand,rust,cream,{body:'slim',head:silver,bib:ink,beak:orange,tail:sand,length:36}),
 species('Pilkasis garnys','Skrisdamas ilgą kaklą sulenkia tarsi raidę S.',grey,coal,silver,{body:'tall',head:snow,crest:ink,bill:'dagger',beak:gold,legs:olive}),
 species('Geltonoji kielė','Ganyklose gaudo gyvulių pabaidytus vabzdžius.',olive,coal,lemon,{body:'slim',head:grey,bars:cream,length:36}),
 species('Laukys','Plaukti padeda plačios odos skiautės pirštų šonuose.',coal,ink,coal,{body:'duck',head:ink,beak:snow,bill:'seed',ring:red,legs:olive}),
 species('Gegutė','Kiaušinius deda į kitų paukščių lizdus.',grey,coal,silver,{body:'slim',spots:coal,ring:gold,legs:gold,length:35}),
 species('Žaliukė','Skrendant uodegos kraštuose blyksteli geltonos plunksnos.',olive,'#687641','#b5c544',{bill:'seed',bars:lemon,beak:cream,tail:lemon}),
 // Vilnius
 species('Didžioji zylė','Juoda juosta per geltoną pilvuką primena kaklaraištį.',olive,grey,lemon,{head:ink,cheek:snow,bib:ink,bars:snow}),
 species('Šarka','Iš šakelių dažnai surenčia net lizdo stogą.',ink,pine,snow,{body:'slim',bib:ink,tail:navy,length:40,bars:snow}),
 species('Paprastasis pelėsakalis','Ieškodamas grobio gali plazdenti ore vienoje vietoje.',rust,nut,cream,{body:'raptor',head:grey,spots:nut,legs:gold,ring:gold,tail:grey}),
 species('Naminis žvirblis','Mėgsta drauge su kaimynais maudytis dulkėse.',nut,rust,silver,{cap:grey,cheek:silver,bib:ink,bill:'seed',bars:cream}),
 species('Šelmeninė kregždė','Lizdą lipdo iš purvo gumulėlių ir žolelių.',navy,ink,cream,{body:'slim',cheek:rust,bib:red,fork:true,length:37}),
 species('Juodasis strazdas','Pavasarį giesmė dažnai skamba dar prieš saulėtekį.',ink,coal,ink,{beak:orange,ring:gold,body:'slim'}),
 species('Naminis karvelis','Kaklo plunksnos šviesoje žvilga žaliai ir violetiškai.',grey,silver,pine,{head:coal,bars:ink,belly:grey,legs:red,ring:orange}),
 species('Mažasis apuokas','Žiemą viename medyje gali dienoti visas būrelis.',nut,rust,cream,{body:'owl',crest:coal,cheek:sand,ring:orange,spots:nut}),
 species('Baltoji kielė','Bėgiodama žeme vis linksi ilga uodega.',grey,ink,snow,{head:snow,cap:ink,bib:ink,body:'slim',bars:snow,length:38}),
 species('Paprastasis varnėnas','Į savo giesmę įpina kitų paukščių balsus.',pine,navy,'#37405c',{beak:gold,spots:cream,legs:rose,head:pine}),
 species('Karklažvirblis','Ant abiejų baltų skruostų turi po juodą dėmelę.',nut,rust,cream,{cheek:snow,mask:ink,bill:'seed',bib:ink,bars:cream}),
 species('Sakalas keleivis','Grobį puola iš aukštai, stačia galva nerdamas žemyn.',grey,navy,cream,{body:'raptor',head:navy,cheek:snow,spots:grey,legs:gold,beak:gold,ring:gold}),
 species('Langinė kregždė','Po pastogių atbrailomis lipdo lizdus su mažyte landa.',navy,ink,snow,{body:'slim',fork:true,length:24}),
 species('Kuosa','Mieste lizdą kartais susisuka kamine.',coal,ink,coal,{head:grey,cap:ink,cheek:ink,ring:silver,body:'slim'}),
 species('Strazdas giesmininkas','Sraigių kiautus daužo į akmenį lyg į priekalą.',nut,'#69473d',cream,{spots:nut,body:'slim',belly:snow}),
 species('Pilkioji varna','Kietą riešutą kartais numeta iš aukštai, kad suskiltų.',grey,ink,grey,{head:ink,bib:ink,bill:'long',body:'slim'}),
 species('Stambiasnapis','Galingu snapu gali sutraiškyti net vyšnios kauliuką.',rust,navy,sand,{bill:'seed',beak:grey,bib:ink,bars:snow,head:sand,length:13}),
 species('Smilginis strazdas','Žiemą būriais užsuka į sodus lesti likusių obuolių.',nut,coal,sand,{head:grey,belly:snow,spots:ink,beak:gold,body:'slim'}),
 // Klaipėda
 species('Jūršarkė','Ryškiu snapu moka atverti moliuskų geldeles.',ink,ink,snow,{body:'wader',bill:'dagger',bib:ink,beak:orange,legs:rose,ring:red}),
 species('Ledinė antis','Žiemą Baltijos jūroje girdėti skambūs patinų balsai.',snow,nut,ink,{body:'duck',cheek:coal,belly:snow,length:38,beak:rose,tail:ink}),
 species('Upinė žuvėdra','Per tuoktuves patinėlis patelei atneša žuvelę.',silver,grey,snow,{body:'slim',head:snow,cap:ink,bill:'long',beak:red,legs:red,fork:true}),
 species('Didysis kormoranas','Po žvejybos dažnai ilsisi plačiai išskleidęs sparnus.',ink,coal,ink,{body:'duck',neck:18,bill:'hook',beak:gold,cheek:cream,legs:ink,ring:pine}),
 species('Jūrinis kirlikas','Lizdas – maža duobutė smėlyje ar tarp akmenukų.',sand,nut,snow,{body:'wader',mask:ink,bib:ink,beak:orange,legs:orange,cheek:snow}),
 species('Urvinė antis','Kartais įsirengia lizdą triušio išraustame urve.',snow,ink,rust,{body:'duck',head:pine,belly:snow,beak:red,legs:rose}),
 species('Rudagalvis kiras','Žiemą iš tamsaus galvos apdaro lieka dėmelė už akies.',silver,grey,snow,{body:'wader',head:'#573c37',beak:red,legs:red,ring:snow}),
 species('Didžioji kuolinga','Lenktu snapu drėgnoje žemėje ieško sliekų.',sand,nut,cream,{body:'wader',bill:'curve',spots:nut,legs:grey,neck:6}),
 species('Klykuolė','Išsiritę jaunikliai iš medžio uokso šoka tiesiai ant žemės.',ink,ink,snow,{body:'duck',head:pine,cheek:snow,ring:gold,bars:snow}),
 species('Didysis baltasis garnys','Vandenyje gali ilgai stovėti nejudėdamas ir tykoti žuvų.',snow,'#deebf8',snow,{body:'tall',bill:'dagger',beak:gold,legs:ink}),
 species('Urvinė kregždė','Stačiame smėlėtame šlaite išsikasa ilgą urvelį lizdui.',sand,nut,snow,{body:'slim',bib:nut,fork:true}),
 species('Alka','Po vandeniu iriasi sparnais, tarsi skristų.',ink,ink,snow,{body:'round',bill:'seed',bars:snow,legs:ink,length:10,bib:ink}),
 species('Pilkoji žąsis','Skrisdamos pulku šios keliauninkės dažnai išsirikiuoja pleištu.',grey,'#73665e',silver,{body:'duck',beak:orange,legs:rose,neck:16,bars:cream}),
 species('Mažoji žuvėdra','Žuvelių dairosi plazdendama virš vandens.',silver,grey,snow,{body:'slim',cap:ink,head:snow,beak:gold,bill:'long',legs:orange,fork:true,length:21}),
 species('Kuoduotoji antis','Nardydama dugne ieško moliuskų.',ink,ink,ink,{body:'duck',belly:snow,crest:ink,ring:gold,beak:grey}),
 species('Sidabrinis kiras','Jaunikliai tik po kelerių metų įgauna suaugusių paukščių spalvas.',silver,grey,snow,{head:snow,body:'wader',beak:gold,legs:rose,tail:ink}),
 species('Didysis dančiasnapis','Smulkūs snapo kraštų dantukai padeda išlaikyti slidžią žuvį.',ink,ink,snow,{body:'duck',head:pine,bill:'long',beak:red,legs:red,bars:snow}),
 species('Jūrinis erelis','Išskleistų sparnų plotis gali viršyti du metrus.',nut,'#5e3d31','#946243',{body:'raptor',head:sand,tail:snow,beak:gold,legs:gold,ring:gold}),
]
export const birdOf=(club:ClubId,hole:number)=>birds[clubs.findIndex(c=>c.id===club)*18+hole-1]

const bills:Record<Bill,string>={
 short:'M12 -1L26 4 12 9Z',seed:'M11 -4Q24 -3 26 6L13 11Z',
 long:'M12 -2L34 4 12 8Z',dagger:'M12 -2L39 4 12 8Z',
 curve:'M12 -2Q34 0 39 19Q28 7 12 6Z',hook:'M12 -4Q30 -4 24 13L20 7 12 9Z',
 flat:'M12 -1Q20 4 27 2Q35 10 13 10Z',crossed:'M12 -3Q27 -4 23 12L19 6 13 6M12 5Q19 9 26 0Q24 13 12 10'
}
let serial=0
export function drawBird({look:l}:Bird,{gold:g=false,shadow=false,hat=true}:{gold?:boolean,shadow?:boolean,hat?:boolean}={}){
 const id='plume'+serial++,dark='#10182b',shade='url(#'+id+')'
 const owl=l.body==='owl',duck=l.body==='duck',raptor=l.body==='raptor'
 const rx=duck?32:owl?24:l.body==='slim'?26:28,ry=duck?17:l.leg>12?18:owl||raptor?26:l.body==='slim'?20:24
 const y=92-l.leg-ry,x=l.length>30?56:l.length>24?49:46
 const h=owl?49:Math.min(l.bill==='curve'||l.bill==='dagger'?60:70,x+(duck?22:14))
 const size=owl?1.26:raptor?1.08:duck||l.leg>12?0.76:1
 const top=owl?39:Math.max(31*size,y-19-l.neck),spots=l.spots
 const paint=(color:string,tone='#ffc339')=>shadow?dark:g?tone:color
 const path=(d:string,c:string)=>`<path d="${d}" fill="${c}"/>`
 const oval=(a:number,b:number,r:number,s:number,c:string)=>`<ellipse cx="${a}" cy="${b}" rx="${r}" ry="${s}" fill="${c}"/>`
 const group=(transform:string,inside:string)=>`<g transform="${transform}">${inside}</g>`
 const eye=(a:number,b:number)=>oval(a,b,6.6,7,g?cream:l.ring??snow)+oval(a+.4,b,4.9,5.6,'#201726')+oval(a+2,b-2,1.9,2,snow)
 const pair=eye(-9,0)+eye(9,0)
 const tail=group(`translate(${x-rx+10} ${y+4}) rotate(${l.length>30?-27:-14}) scale(${l.length/25} 1)`,
  path(l.fork?'M3 -8L-26 -13 -10 0 -26 11 4 6Z':'M4 -7L-24 -9Q-29 -2 -22 5L4 8Z',paint(l.tail,'#c37710')))
 const legs=[-7,7].map(a=>group(`translate(${x+a} 92)`,`<path d="M0 -${l.leg+4}V0H8M0 0L-3 2" stroke="${paint(l.legs,'#a95216')}" stroke-width="3.6" stroke-linecap="round"/>`)).join('')
 const body=group(`translate(${x} ${y}) scale(${rx/28} ${ry/24})`,
  oval(0,0,28,24,paint(l.back))+oval(6,2,22,22,paint(l.belly,'#fff09a'))+
  oval(10,-6,17,15,paint(l.breast,'#ffcb36'))+
  (l.bib?path('M3 -18Q13 12 26 -9Z',paint(l.bib,'#ac5b07')):'')+
  (spots?[5,12,19,9,16].map((a,i)=>oval(a,i<3?6:13,1.5,2.4,paint(spots,'#ab6108'))).join(''):'')+
  path('M-34 7Q-19 -22 -4 -13C15 -2 -6 21 -34 7Z',paint(l.wing,'#dc8615'))+
  (l.bars?path('M-25 -3L-22 -6Q-18 4 -8 8L-13 10ZM-17 -10L-13 -12Q-10 -3 -2 1L-4 5Z',paint(l.bars,cream)):'')+
  (shadow?'':oval(0,0,28,24,shade)))
 const neck=l.neck?`<path d="M${x+16} ${y}Q${h+2} ${y-9} ${h} ${top}" stroke="${paint(l.breast)}" stroke-width="15" stroke-linecap="round"/>`:''
 const crown=l.crest?path(owl?'M-15 -4L-18 -21 -3 -10H3L18 -21 15 -4Z':
  l.bill==='curve'?'M-6 0L-39 -2 -36 -11 -32 -9 -32 -18 -25 -15 -23 -25 -7 -12Z':'M-6 1Q-21 -6 -32 -20Q-11 -18 -3 -7Z',paint(l.crest)):''
 const head=group(`translate(${h} ${top}) scale(${size})`,crown+
  oval(0,0,18,17,paint(l.head))+
  path('M-18 0Q-16 -23 6 -16Q15 -13 17 -6Q-3 -7 -18 0',paint(l.cap,'#eba217'))+
  (owl?oval(-8,1,9,11,paint(l.cheek,cream))+oval(8,1,9,11,paint(l.cheek,cream))+path('M-4 5L0 12 4 5',paint(l.beak)):
   oval(5,7,11,9,paint(l.cheek,'#ffe992'))+(l.mask?path('M-17 -4L15 -6 17 2 4 1Q-7 5 -17 -4',paint(l.mask,'#a95506')):'')+
   path(bills[l.bill],paint(l.beak,'#ae5c0d')))+
  (shadow?'':owl?pair:eye(6,-2))+
  (hat?group('rotate(-10)',path('M-16 -11Q-12 -37 13 -25L23 -16 11 -19 16 -9Z',paint('#ed233d'))+
   oval(22,-16,5,5,paint(snow,cream))+path('M-18 -13Q0 -19 16 -13Q21 -5 13 -6Q0 -10 -16 -6Q-21 -6 -18 -13',paint(snow,cream))):''))
 const star=path('M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8',snow)
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" style="fill:none;stroke:none">
 <defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".24"/><stop offset=".54" stop-opacity="0"/><stop offset="1" stop-color="#532042" stop-opacity=".21"/></linearGradient></defs>
 ${legs+tail+body+neck+head}
 ${shadow?group(`translate(${h} ${top}) scale(${size*.89})`,`<g class="bird-blink">${pair}</g>`):
 g?group('translate(30 50)',star)+group('translate(82 72)',star)+group('translate(18 24) scale(.7)',star):''}</svg>`
}
