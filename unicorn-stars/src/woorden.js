// Woorden en zinnen voor het talenspel. Per regel: Nederlands|Engels|Spaans|plaatje. Een regel erbij zetten is genoeg om een woord toe te voegen.
// Een vijfde stuk na het plaatje is de groep: foute antwoorden komen dan uit dezelfde groep (kleur bij kleur, getal bij getal).
const lijst = t => t.trim().split('\n').map(r => r.split('|')).map(r => ({ id: r[0], t: r.slice(0, 3), beeld: r[3], groep: r[4] || '' }));
export const THEMAS = [
  { id: 'dieren', naam: 'Dieren', beeld: '🐶', l: lijst(`
Hond|Dog|Perro|🐶
Kat|Cat|Gato|🐱
Paard|Horse|Caballo|🐴
Vogel|Bird|Pájaro|🐦
Vis|Fish|Pez|🐟
Koe|Cow|Vaca|🐮
Varken|Pig|Cerdo|🐷
Schaap|Sheep|Oveja|🐑
Konijn|Rabbit|Conejo|🐰
Kikker|Frog|Rana|🐸
Aap|Monkey|Mono|🐵
Beer|Bear|Oso|🐻
Leeuw|Lion|León|🦁
Olifant|Elephant|Elefante|🐘
Schildpad|Turtle|Tortuga|🐢
Vlinder|Butterfly|Mariposa|🦋
Bij|Bee|Abeja|🐝
Slang|Snake|Serpiente|🐍
Eend|Duck|Pato|🦆
Draak|Dragon|Dragón|🐲`) },
  { id: 'eten', naam: 'Eten', beeld: '🍎', l: lijst(`
Appel|Apple|Manzana|🍎
Banaan|Banana|Plátano|🍌
Aardbei|Strawberry|Fresa|🍓
Druiven|Grapes|Uvas|🍇
Citroen|Lemon|Limón|🍋
Brood|Bread|Pan|🍞
Kaas|Cheese|Queso|🧀
Melk|Milk|Leche|🥛
Ei|Egg|Huevo|🥚
Wortel|Carrot|Zanahoria|🥕
Kip|Chicken|Pollo|🍗
Rijst|Rice|Arroz|🍚
Koekje|Cookie|Galleta|🍪
Taart|Cake|Tarta|🎂
IJsje|Ice cream|Helado|🍦
Snoep|Candy|Caramelo|🍬
Honing|Honey|Miel|🍯
Soep|Soup|Sopa|🍲`) },
  { id: 'thuis', naam: 'Thuis', beeld: '🏠', l: lijst(`
Huis|House|Casa|🏠
Deur|Door|Puerta|🚪
Stoel|Chair|Silla|🪑
Bed|Bed|Cama|🛏️
Boek|Book|Libro|📕
Sleutel|Key|Llave|🔑
Klok|Clock|Reloj|🕰️
Lepel|Spoon|Cuchara|🥄
Kaars|Candle|Vela|🕯️
Rugzak|Backpack|Mochila|🎒
Potlood|Pencil|Lápiz|✏️
Schaar|Scissors|Tijeras|✂️
Telefoon|Phone|Teléfono|📱
Cadeau|Present|Regalo|🎁
Ballon|Balloon|Globo|🎈
Bal|Ball|Pelota|⚽
Zeep|Soap|Jabón|🧼
Teddybeer|Teddy bear|Osito|🧸`) },
  { id: 'buiten', naam: 'Buiten', beeld: '🌈', l: lijst(`
Zon|Sun|Sol|☀️
Maan|Moon|Luna|🌙
Ster|Star|Estrella|⭐
Wolk|Cloud|Nube|☁️
Regen|Rain|Lluvia|🌧️
Regenboog|Rainbow|Arcoíris|🌈
Sneeuwman|Snowman|Muñeco de nieve|⛄
Vuur|Fire|Fuego|🔥
Boom|Tree|Árbol|🌳
Bloem|Flower|Flor|🌻
Berg|Mountain|Montaña|🏔️
Strand|Beach|Playa|🏖️
Kasteel|Castle|Castillo|🏰
Fiets|Bike|Bicicleta|🚲
Auto|Car|Coche|🚗
Trein|Train|Tren|🚂
Boot|Boat|Barco|⛵
Vliegtuig|Plane|Avión|✈️
Raket|Rocket|Cohete|🚀`) },
  { id: 'lijf', naam: 'Lijf en kleren', beeld: '👟', l: lijst(`
Oog|Eye|Ojo|👁️
Oor|Ear|Oreja|👂
Neus|Nose|Nariz|👃
Mond|Mouth|Boca|👄
Tand|Tooth|Diente|🦷
Hand|Hand|Mano|✋
Voet|Foot|Pie|🦶
Been|Leg|Pierna|🦵
Schoen|Shoe|Zapato|👟
Sok|Sock|Calcetín|🧦
Broek|Trousers|Pantalón|👖
Jurk|Dress|Vestido|👗
Jas|Coat|Abrigo|🧥
Hoed|Hat|Sombrero|🎩
Bril|Glasses|Gafas|👓
Sjaal|Scarf|Bufanda|🧣
Kroon|Crown|Corona|👑`) },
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
