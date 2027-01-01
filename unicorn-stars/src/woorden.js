// Woorden en zinnen voor het talenspel. Per regel: Nederlands|Engels|Spaans|plaatje. Een regel erbij zetten is genoeg om een woord toe te voegen.
// Een vijfde stuk na het plaatje is de groep: foute antwoorden komen dan uit dezelfde groep (kleur bij kleur, getal bij getal).
// Nederlandse en Spaanse woorden krijgen hun lidwoord erbij: dat leer je best meteen mee.
const los = t => { const k = t.replace(/^(De|Het|El|La|Las|Los) /, ''); return k[0].toUpperCase() + k.slice(1); };
export const zonder = los;
const lijst = t => t.trim().split('\n').map(r => r.split('|')).map(r => ({ id: los(r[0]), t: r.slice(0, 3), beeld: r[3], groep: r[4] || '' }));
export const THEMAS = [
  { id: 'dieren', naam: 'Dieren', beeld: '🐶', l: lijst(`
De hond|Dog|El perro|🐶
De kat|Cat|El gato|🐱
Het paard|Horse|El caballo|🐴
De vogel|Bird|El pájaro|🐦
De vis|Fish|El pez|🐟
De koe|Cow|La vaca|🐮
Het varken|Pig|El cerdo|🐷
Het schaap|Sheep|La oveja|🐑
Het konijn|Rabbit|El conejo|🐰
De kikker|Frog|La rana|🐸
De aap|Monkey|El mono|🐵
De beer|Bear|El oso|🐻
De leeuw|Lion|El león|🦁
De olifant|Elephant|El elefante|🐘
De schildpad|Turtle|La tortuga|🐢
De vlinder|Butterfly|La mariposa|🦋
De bij|Bee|La abeja|🐝
De slang|Snake|La serpiente|🐍
De eend|Duck|El pato|🦆
De draak|Dragon|El dragón|🐲`) },
  { id: 'eten', naam: 'Eten', beeld: '🍎', l: lijst(`
De appel|Apple|La manzana|🍎
De banaan|Banana|El plátano|🍌
De aardbei|Strawberry|La fresa|🍓
De druiven|Grapes|Las uvas|🍇
De citroen|Lemon|El limón|🍋
Het brood|Bread|El pan|🍞
De kaas|Cheese|El queso|🧀
De melk|Milk|La leche|🥛
Het ei|Egg|El huevo|🥚
De wortel|Carrot|La zanahoria|🥕
De kip|Chicken|El pollo|🍗
De rijst|Rice|El arroz|🍚
Het koekje|Cookie|La galleta|🍪
De taart|Cake|La tarta|🎂
Het ijsje|Ice cream|El helado|🍦
Het snoep|Candy|El caramelo|🍬
De honing|Honey|La miel|🍯
De soep|Soup|La sopa|🍲`) },
  { id: 'thuis', naam: 'Thuis', beeld: '🏠', l: lijst(`
Het huis|House|La casa|🏠
De deur|Door|La puerta|🚪
De stoel|Chair|La silla|🪑
Het bed|Bed|La cama|🛏️
Het boek|Book|El libro|📕
De sleutel|Key|La llave|🔑
De klok|Clock|El reloj|🕰️
De lepel|Spoon|La cuchara|🥄
De kaars|Candle|La vela|🕯️
De rugzak|Backpack|La mochila|🎒
Het potlood|Pencil|El lápiz|✏️
De schaar|Scissors|Las tijeras|✂️
De telefoon|Phone|El teléfono|📱
Het cadeau|Present|El regalo|🎁
De ballon|Balloon|El globo|🎈
De bal|Ball|La pelota|⚽
De zeep|Soap|El jabón|🧼
De teddybeer|Teddy bear|El osito|🧸`) },
  { id: 'buiten', naam: 'Buiten', beeld: '🌈', l: lijst(`
De zon|Sun|El sol|☀️
De maan|Moon|La luna|🌙
De ster|Star|La estrella|⭐
De wolk|Cloud|La nube|☁️
De regen|Rain|La lluvia|🌧️
De regenboog|Rainbow|El arcoíris|🌈
De sneeuwman|Snowman|El muñeco de nieve|⛄
Het vuur|Fire|El fuego|🔥
De boom|Tree|El árbol|🌳
De bloem|Flower|La flor|🌻
De berg|Mountain|La montaña|🏔️
Het strand|Beach|La playa|🏖️
Het kasteel|Castle|El castillo|🏰
De fiets|Bike|La bicicleta|🚲
De auto|Car|El coche|🚗
De trein|Train|El tren|🚂
De boot|Boat|El barco|⛵
Het vliegtuig|Plane|El avión|✈️
De raket|Rocket|El cohete|🚀`) },
  { id: 'lijf', naam: 'Lijf en kleren', beeld: '👟', l: lijst(`
Het oog|Eye|El ojo|👁️
Het oor|Ear|La oreja|👂
De neus|Nose|La nariz|👃
De mond|Mouth|La boca|👄
De tand|Tooth|El diente|🦷
De hand|Hand|La mano|✋
De voet|Foot|El pie|🦶
Het been|Leg|La pierna|🦵
De schoen|Shoe|El zapato|👟
De sok|Sock|El calcetín|🧦
De broek|Trousers|El pantalón|👖
De jurk|Dress|El vestido|👗
De jas|Coat|El abrigo|🧥
De hoed|Hat|El sombrero|🎩
De bril|Glasses|Las gafas|👓
De sjaal|Scarf|La bufanda|🧣
De kroon|Crown|La corona|👑`) },
  { id: 'kleuren', naam: 'Kleuren en tellen', beeld: '🔴', l: lijst(`
Rood|Red|Rojo|🔴|k
Blauw|Blue|Azul|🔵|k
Geel|Yellow|Amarillo|🟡|k
Groen|Green|Verde|🟢|k
Oranje|Orange|Naranja|🟠|k
Paars|Purple|Morado|🟣|k
Bruin|Brown|Marrón|🟤|k
Zwart|Black|Negro|⚫|k
Wit|White|Blanco|⚪|k
Een|One|Uno|1|g
Twee|Two|Dos|2|g
Drie|Three|Tres|3|g
Vier|Four|Cuatro|4|g
Vijf|Five|Cinco|5|g
Zes|Six|Seis|6|g
Zeven|Seven|Siete|7|g
Acht|Eight|Ocho|8|g
Negen|Nine|Nueve|9|g
Tien|Ten|Diez|10|g`) },
  { id: 'praten', naam: 'Ik en jij', beeld: '👋', zin: true, l: lijst(`
Hallo!|Hello!|¡Hola!|👋
Tot ziens!|Goodbye!|¡Adiós!|👋🚪
Goedemorgen!|Good morning!|¡Buenos días!|🌅
Slaapwel!|Good night!|¡Buenas noches!|🌙😴
Dank je wel!|Thank you!|¡Gracias!|🎁😊
Gelukkige verjaardag!|Happy birthday!|¡Feliz cumpleaños!|🎂🎈
Ja|Yes|Sí|✅
Nee|No|No|❌
Ik hou van jou|I love you|Te quiero|😍❤️
Ik ben blij|I am happy|Estoy feliz|😄
Ik ben verdrietig|I am sad|Estoy triste|😢
Ik heb slaap|I am sleepy|Tengo sueño|🥱
Ik heb het koud|I am cold|Tengo frío|🥶
Ik heb het warm|I am hot|Tengo calor|🥵
Ik heb honger|I am hungry|Tengo hambre|😋🍽️
Ik heb dorst|I am thirsty|Tengo sed|😛🥤
Ik weet het niet|I don't know|No lo sé|🤷
Goed gedaan!|Well done!|¡Bien hecho!|👍
Wil je spelen?|Do you want to play?|¿Quieres jugar?|🎲❓
Waar is het toilet?|Where is the toilet?|¿Dónde está el baño?|🚽❓`) },
  { id: 'zinnen', naam: 'Hele zinnen', beeld: '📖', zin: true, bouw: true, l: lijst(`
slaapt|is sleeping|duerme|💤
zingt|is singing|canta|🎵
eet een appel|is eating an apple|come una manzana|🍎
eet taart|is eating cake|come tarta|🎂
drinkt melk|is drinking milk|bebe leche|🥛
leest een boek|is reading a book|lee un libro|📖
speelt voetbal|is playing football|juega al fútbol|⚽
speelt gitaar|is playing guitar|toca la guitarra|🎸
rijdt met de fiets|is riding a bike|monta en bici|🚲
heeft een ballon|has a balloon|tiene un globo|🎈
heeft een cadeau|has a present|tiene un regalo|🎁
draagt een kroon|is wearing a crown|lleva una corona|👑`) },
];
// Wie doet het? Samen met een stuk hierboven wordt dat een zin.
export const WIE = lijst(`
De hond|The dog|El perro|🐶
De kat|The cat|El gato|🐱
De beer|The bear|El oso|🐻
De aap|The monkey|El mono|🐵
Het varken|The pig|El cerdo|🐷
De unicorn|The unicorn|El unicornio|🦄`);
