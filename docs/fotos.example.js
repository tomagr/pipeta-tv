// Ejemplo del archivo local app/src/main/assets/photos/fotos.js (esa carpeta está en .gitignore).
// Copialo ahí, poné tus fotos .jpg al lado y escribí una frase por foto.
// Cada {clave} se reemplaza por uno de sus apodos al azar en cada desafío.

const APODOS = {
  ana: ['Ana', 'Anita', 'la Pulga'],
  leo: ['Leo', 'el León', 'Leíto'],
};

const FOTOS = [
  { archivo: 'playa.jpg', frase: '{ana} tiene un balde rojo' },
  { archivo: 'torta.jpg', frase: '{leo} sopla las velas' },
  { archivo: 'abrazo.jpg', frase: '{ana} abraza a {leo}' },
  // "lugar" evita que dos fotos muy parecidas salgan juntas como opciones.
  { archivo: 'museo-1.jpg', frase: '{leo} está al revés', lugar: 'museo' },
  { archivo: 'museo-2.jpg', frase: '{leo} salta', lugar: 'museo' },
];
