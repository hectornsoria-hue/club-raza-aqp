/* =========================================================
   Club Raza AQP · Interacciones de la página hecha en Divi
   Basado en landing/assets/js/main.js. La diferencia: en Divi solo se editan
   textos y fotos, así que este archivo arma los controles (puntos, flechas, la
   lista de valores, los íconos y los números) a partir de lo que haya en la
   página. Si se cambia un nombre o se agrega un entrenador, todo se actualiza solo.
   No se carga dentro del constructor de Divi.
   ========================================================= */

const CLUB = {
  whatsapp: '51972265156',   // principal, recibe las inscripciones (el otro número, 987 102 618, figura en Contacto)
  correo: 'clubrazaaqp@gmail.com',
  instagram: 'clubrazaaqp',
};

const reduceMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const urlWhatsApp = (texto) => `https://wa.me/${CLUB.whatsapp}?text=${encodeURIComponent(texto)}`;

/* ---------- Ayudas para crear piezas ---------- */
function crear(etiqueta, clase = '', texto = '') {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}
function boton(clase) {
  const b = crear('button', clase);
  b.type = 'button';
  return b;
}
function icono(nombre, clase) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', clase);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#i-${nombre}`);
  svg.append(use);
  return svg;
}
const iniciales = (nombre) => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

/* ---------- Fotos que todavía no existen ----------
   Nunca se muestra un recuadro de "foto pendiente" al visitante:
   - .foto--opcional y .foto--fondo desaparecen y el diseño se acomoda sin ellas
     (el texto ocupa el espacio o el mosaico queda como bloque de color);
   - las demás quedan preparadas: los equipos con el escudo tenue y los
     entrenadores como bloque amarillo con sus iniciales.
   En Divi, una imagen sin foto elegida no tiene <img>. */
function configurarFotos() {
  document.querySelectorAll('.foto').forEach((foto) => {
    const img = foto.querySelector('img');
    const faltante = () => {
      if (foto.matches('.foto--opcional, .foto--fondo')) {
        foto.remove();
      } else {
        foto.classList.add('foto--pendiente');
        img?.remove();
      }
    };
    const cargada = () => foto.closest('.mosaico')?.classList.add('mosaico--con-foto');
    if (!img || !img.getAttribute('src')) faltante();
    else if (img.complete && img.naturalWidth === 0) faltante();
    else if (img.complete) cargada();
    else {
      img.addEventListener('error', faltante, { once: true });
      img.addEventListener('load', cargada, { once: true });
    }
  });
}

/* ---------- Portada: fotos que cambian solas cada 3 segundos ----------
   Sin controles a la vista (sin puntos ni pausa, pedido del club el 2026-12-03).
   Se detiene sola cuando la portada sale de la pantalla o la pestaña se oculta.
   Si la persona pidió reducir el movimiento en su equipo, queda fija en la primera foto. */
const SEGUNDOS_POR_FOTO = 3;

function configurarPresentacion() {
  const contenedor = document.querySelector('[data-presentacion]');
  if (!contenedor) return;
  const fotos = [...contenedor.querySelectorAll('.portada__foto')].filter((f) => f.querySelector('img'));
  if (fotos.length < 2) return;

  const portada = contenedor.closest('.portada');
  let actual = 0;
  let temporizador = null;
  let visible = true;

  const mostrar = (n) => {
    actual = (n + fotos.length) % fotos.length;
    fotos.forEach((f, k) => f.classList.toggle('is-activa', k === actual));
  };
  const avanzar = () => {
    clearInterval(temporizador);
    temporizador = null;
    if (reduceMovimiento || !visible || document.hidden) return;
    temporizador = setInterval(() => mostrar(actual + 1), SEGUNDOS_POR_FOTO * 1000);
  };

  document.addEventListener('visibilitychange', avanzar);
  new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; avanzar(); }).observe(portada);

  mostrar(0);
  avanzar();
}

/* ---------- Menú: sección activa y menú móvil ----------
   - La sección visible se marca con aria-current (línea amarilla).
   - Al hacer clic con el mouse, el enlace no se queda con el recuadro de foco;
     con teclado el foco sigue siendo visible.
   - En móvil, la hamburguesa abre un panel a pantalla completa. */
function configurarMenu() {
  const cabecera = document.querySelector('[data-cabecera]');
  const boton = document.querySelector('[data-abrir-menu]');
  if (!cabecera || !boton) return;
  const etiqueta = boton.querySelector('.visualmente-oculto');
  const enlaces = [...cabecera.querySelectorAll('.menu__lista a')];
  const movil = window.matchMedia('(max-width: 1200px)');

  const abrir = (abierto, conTeclado = false) => {
    if (abierto) cabecera.style.setProperty('--menu-arriba', `${Math.round(cabecera.getBoundingClientRect().bottom)}px`);
    cabecera.classList.toggle('is-abierta', abierto);
    document.documentElement.classList.toggle('menu-abierto', abierto);
    boton.setAttribute('aria-expanded', String(abierto));
    etiqueta.textContent = abierto ? 'Cerrar menú' : 'Abrir menú';
    if (abierto && conTeclado) enlaces[0]?.focus({ preventScroll: true });
  };
  // e.detail === 0 cuando el botón se activa con el teclado
  boton.addEventListener('click', (e) => abrir(!cabecera.classList.contains('is-abierta'), e.detail === 0));
  cabecera.querySelectorAll('.menu a, .cabecera__cta').forEach((a) => a.addEventListener('click', (e) => {
    abrir(false);
    if (e.detail > 0) a.blur();
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && cabecera.classList.contains('is-abierta')) {
      abrir(false);
      boton.focus();
    }
  });
  movil.addEventListener('change', () => { if (!movil.matches) abrir(false); });

  // sección activa
  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        enlaces.forEach((a) => {
          if (a.getAttribute('href') === `#${entrada.target.id}`) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  // en las páginas legales los enlaces llevan a la portada ("https://…/#club"): no se marcan
  enlaces.forEach((a) => {
    const destino = a.getAttribute('href') || '';
    if (!/^#[\w-]+$/.test(destino)) return;
    const seccion = document.querySelector(destino);
    if (seccion) observador.observe(seccion);
  });
}

/* ---------- Aparición suave al hacer scroll ([data-revelar]) ---------- */
function configurarRevelado() {
  const piezas = [...document.querySelectorAll('[data-revelar]')];
  if (!piezas.length) return;
  if (reduceMovimiento || !('IntersectionObserver' in window)) {
    piezas.forEach((p) => p.classList.add('is-visible'));
    return;
  }
  // las tarjetas de una misma fila aparecen una tras otra
  piezas.forEach((p) => {
    const hermanos = [...p.parentElement.querySelectorAll(':scope > [data-revelar]')];
    p.style.setProperty('--retraso', `${Math.min(hermanos.indexOf(p), 4) * 0.08}s`);
  });
  const observador = new IntersectionObserver(
    (entradas) => entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      entrada.target.classList.add('is-visible');
      observador.unobserve(entrada.target);
    }),
    { rootMargin: '0px 0px -10% 0px' }
  );
  piezas.forEach((p) => observador.observe(p));
}

/* ---------- Pasadores: Valores y Cuerpo técnico ----------
   Muestra un paso a la vez. Se avanza con clic en la tarjeta, con los botones
   (siguiente, anterior, la lista o los puntos), con las flechas del teclado o
   deslizando el dedo. El cambio se anuncia a los lectores de pantalla.
   Los controles se arman aquí, a partir de los pasos que haya en la página. */
function armarValores(pasador, escena, pasos, nombreDe) {
  // Las tarjetas van sin ícono ni contador "01 / 04" (pedido del club, 2026-12-03), y la
  // lista de la izquierda lleva un guion en vez de "01, 02…" (pedido del club, 2026-12-04).
  const lista = crear('ul', 'valores-pasador__nav');
  lista.setAttribute('role', 'list');
  const opciones = pasos.map((paso, n) => {
    const opcion = boton('valores-pasador__opcion');
    opcion.dataset.ir = String(n);
    const guion = crear('span', 'valores-pasador__guion');
    guion.setAttribute('aria-hidden', 'true');
    opcion.append(guion, nombreDe(paso));
    const li = crear('li');
    li.append(opcion);
    lista.append(li);
    return opcion;
  });
  pasador.prepend(lista);

  const progreso = crear('span', 'pasador__progreso');
  progreso.setAttribute('aria-hidden', 'true');
  // "Siguiente" es solo una flecha (pedido del club, 2026-12-03); el nombre queda para lectores de pantalla
  const siguiente = boton('pasador__siguiente pasador__siguiente--flecha');
  siguiente.dataset.siguiente = '';
  siguiente.setAttribute('aria-label', 'Siguiente valor');
  siguiente.append(icono('flecha', 'ico'));
  escena.prepend(progreso);
  escena.append(siguiente);
  return { opciones, contador: null };
}

function armarTecnicos(pasador, escena, pasos, nombreDe) {
  const marco = escena.closest('.tecnicos__marco') || escena;
  const anterior = boton('pasador__flecha');
  anterior.dataset.anterior = '';
  anterior.setAttribute('aria-label', 'Entrenador anterior');
  anterior.append(icono('flecha', 'ico ico--girado'));
  const siguiente = boton('pasador__flecha');
  siguiente.dataset.siguiente = '';
  siguiente.setAttribute('aria-label', 'Siguiente entrenador');
  siguiente.append(icono('flecha', 'ico'));
  marco.prepend(anterior);
  marco.append(siguiente);

  const puntos = crear('div', 'tecnicos__puntos');
  const opciones = pasos.map((paso, n) => {
    const punto = boton('tecnicos__punto');
    punto.dataset.ir = String(n);
    punto.setAttribute('aria-label', `Ver a ${nombreDe(paso)}`);
    puntos.append(punto);
    // sin foto se ven las iniciales: se sacan del nombre, así siempre coinciden
    const foto = paso.querySelector('.entrenador__foto');
    if (foto) foto.dataset.iniciales = iniciales(nombreDe(paso));
    return punto;
  });
  const contador = crear('p', 'tecnicos__contador');
  contador.setAttribute('aria-hidden', 'true');
  marco.after(puntos, contador);
  return { opciones, contador };
}

function configurarPasadores() {
  document.querySelectorAll('[data-pasador]').forEach((pasador) => {
    const escena = pasador.querySelector('[data-escena]');
    const pasos = [...pasador.querySelectorAll('[data-paso]')];
    if (!escena || pasos.length < 2) return;

    const nombreDe = (paso) => (paso.querySelector('.valor__nombre, h3, h4')?.textContent || '').trim();
    pasos.forEach((paso, n) => {
      paso.setAttribute('aria-roledescription', 'diapositiva');
      paso.setAttribute('aria-label', `${n + 1} de ${pasos.length}: ${nombreDe(paso)}`);
    });

    const { opciones, contador } = pasador.dataset.pasador === 'tecnicos'
      ? armarTecnicos(pasador, escena, pasos, nombreDe)
      : armarValores(pasador, escena, pasos, nombreDe);
    const vivo = crear('p', 'visualmente-oculto');
    vivo.setAttribute('aria-live', 'polite');
    pasador.append(vivo);

    let actual = Math.max(0, pasos.findIndex((p) => p.classList.contains('is-activo')));

    const mostrar = (indice, anunciar = true) => {
      const anterior = actual;
      actual = (indice + pasos.length) % pasos.length;
      const haciaAtras = indice < anterior && !(anterior === pasos.length - 1 && actual === 0);
      pasador.classList.toggle('va-atras', haciaAtras);
      pasos.forEach((paso, n) => paso.classList.toggle('is-activo', n === actual));
      opciones.forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.ir) === actual)));
      pasador.style.setProperty('--avance', ((actual + 1) / pasos.length).toFixed(3));
      if (contador) contador.textContent = `${actual + 1} / ${pasos.length}`;
      if (anunciar) vivo.textContent = pasos[actual].getAttribute('aria-label') || '';
    };

    pasador.querySelectorAll('[data-siguiente]').forEach((b) => b.addEventListener('click', () => mostrar(actual + 1)));
    pasador.querySelectorAll('[data-anterior]').forEach((b) => b.addEventListener('click', () => mostrar(actual - 1)));
    opciones.forEach((b) => b.addEventListener('click', () => mostrar(Number(b.dataset.ir))));

    // flechas del teclado sobre la lista o los puntos
    pasador.addEventListener('keydown', (e) => {
      if (!e.target.matches('[data-ir]') || !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
      e.preventDefault();
      mostrar(actual + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1));
      opciones.find((b) => Number(b.dataset.ir) === actual)?.focus();
    });

    // deslizar con el dedo (o arrastrar con el mouse) cambia de paso; un clic simple avanza
    let inicioX = null;
    let arrastro = false;
    escena.addEventListener('pointerdown', (e) => { inicioX = e.clientX; arrastro = false; });
    escena.addEventListener('pointerup', (e) => {
      if (inicioX === null) return;
      const dx = e.clientX - inicioX;
      inicioX = null;
      if (Math.abs(dx) > 40) {
        arrastro = true;
        mostrar(actual + (dx < 0 ? 1 : -1));
      }
    });
    escena.addEventListener('click', (e) => {
      if (arrastro || e.target.closest('a, button, input')) return;
      if (window.getSelection()?.toString()) return;   // si la persona está seleccionando texto, no avanzar
      mostrar(actual + 1);
    });

    mostrar(actual, false);
  });
}

/* ---------- Inscripción: nombre y edad → mensaje listo para WhatsApp ---------- */
/* Categorías y horario anual confirmados por el club. Mayores de 17 no tienen categoría:
   se les invita a escribir igual. */
const HORARIO_PEQUENOS = 'martes y jueves de 3:45 a 5:00 p. m. y sábados de 2:00 a 3:30 p. m.';
const HORARIO_GRANDES = 'martes y jueves de 5:00 a 6:30 p. m. y sábados de 12:30 a 2:00 p. m.';
// el mismo horario, por días, para la tarjeta de la categoría sugerida
const DIAS_PEQUENOS = [['Martes y jueves', '3:45 a 5:00 p. m.'], ['Sábados', '2:00 a 3:30 p. m.']];
const DIAS_GRANDES = [['Martes y jueves', '5:00 a 6:30 p. m.'], ['Sábados', '12:30 a 2:00 p. m.']];
function categoriaPorEdad(edad) {
  if (edad >= 18) return null;
  const limites = [6, 8, 10, 12, 14, 16, 18];
  const limite = limites.find((l) => edad < l);
  const pequenos = limite <= 12;
  return {
    nombre: `U${limite}`,
    horario: pequenos ? HORARIO_PEQUENOS : HORARIO_GRANDES,
    dias: pequenos ? DIAS_PEQUENOS : DIAS_GRANDES,
  };
}

/* Tarjeta de la categoría sugerida (2026-12-04: antes era una frase que se veía apretada).
   Las pausas ocultas (": ", ". ") hacen que el lector de pantalla no junte las palabras. */
function tarjetaCategoria(cat) {
  const pausa = (texto) => crear('span', 'visualmente-oculto', texto);
  const titulo = crear('span', 'edad-cat__titulo', 'Categoría sugerida');
  titulo.append(pausa(': '));
  const sigla = crear('span', 'edad-cat__sigla', cat.nombre);
  sigla.append(pausa('. '));
  const horario = crear('span', 'edad-cat__horario');
  cat.dias.forEach(([dias, horas]) => {
    const fila = crear('span', 'edad-cat__fila');
    const horasEl = crear('span', 'edad-cat__horas', horas);
    horasEl.append(pausa('. '));
    fila.append(crear('span', 'edad-cat__dias', dias), ' ', horasEl);
    horario.append(fila);
  });
  const nota = crear('span', 'edad-cat__nota', 'Es orientativa: el club la confirma al inscribirte.');
  return [titulo, sigla, horario, nota];
}

/* Formulario único «Únete a la familia Raza» (desde el 4 de diciembre de 2026): al escribir
   la edad del deportista, sugiere la categoría y su horario. El envío lo maneja legal/legal.js. */
function configurarEdad() {
  const form = document.querySelector('[data-contacto]');
  const campoEdad = form?.elements.edad;
  const ayuda = form?.querySelector('[data-edad-ayuda]');
  if (!campoEdad || !ayuda) return;
  const inicial = ayuda.textContent;

  // al salir del campo se marca el error; mientras se escribe "12", el "1" todavía no lo es
  const pintar = (alSalir = false) => {
    const texto = campoEdad.value.trim();
    const edad = Number(texto);
    ayuda.classList.remove('contacto-form__edad-ayuda--categoria');
    if (texto === '' || (!alSalir && /^[0-2]$/.test(texto))) { ayuda.textContent = inicial; return; }
    if (!/^\d{1,2}$/.test(texto) || edad < 3) {
      ayuda.textContent = 'Escribe la edad en años, por ejemplo 12.';
      return;
    }
    const cat = categoriaPorEdad(edad);
    if (cat) {
      ayuda.classList.add('contacto-form__edad-ayuda--categoria');
      ayuda.replaceChildren(...tarjetaCategoria(cat));
    } else {
      ayuda.textContent = 'Nuestras categorías van de U6 a U18. Escríbenos igual y te orientamos.';
    }
  };
  campoEdad.addEventListener('input', () => pintar());
  campoEdad.addEventListener('change', () => pintar(true));
  form.addEventListener('reset', () => setTimeout(pintar));   // tras enviar, vuelve al texto inicial
}

/* El formulario de WhatsApp (nombre y edad) ya no está en la portada; se deja por si vuelve. */
function configurarArmador() {
  const form = document.querySelector('[data-armador]');
  if (!form) return;
  const ayuda = form.querySelector('[data-edad-ayuda]');
  const enviar = form.querySelector('[data-enviar]');
  const estado = form.querySelector('[data-estado]');
  const campoEdad = form.elements.edad;

  const leer = () => {
    const nombre = form.elements.nombre.value.trim().replace(/\s+/g, ' ');
    const texto = campoEdad.value.trim();
    const edad = Number(texto);
    const valida = texto !== '' && Number.isInteger(edad) && edad >= 3 && edad <= 99;
    return { nombre, edad: valida ? edad : null, escrita: texto !== '' };
  };

  const mensaje = ({ nombre, edad }) => {
    const partes = ['¡Hola, Club Raza AQP! Quiero información para entrenar handball.'];
    if (nombre) partes.push(`Nombre: ${nombre}.`);
    if (edad) {
      const cat = categoriaPorEdad(edad);
      partes.push(cat ? `Edad: ${edad} años (categoría sugerida: ${cat.nombre}).` : `Edad: ${edad} años.`);
    }
    partes.push('¿Cómo puedo inscribirme?');
    return partes.join(' ');
  };

  const pintar = () => {
    const datos = leer();
    if (datos.escrita && !datos.edad) {
      campoEdad.setAttribute('aria-invalid', 'true');
      ayuda.textContent = 'Escribe la edad en años, por ejemplo 12.';
    } else {
      campoEdad.removeAttribute('aria-invalid');
      const cat = datos.edad ? categoriaPorEdad(datos.edad) : null;
      if (cat) {
        const b = document.createElement('b');
        b.textContent = cat.nombre;
        ayuda.replaceChildren('Categoría sugerida: ', b, `. Entrena ${cat.horario} El club la confirma al inscribirte.`);
      } else if (datos.edad) {
        ayuda.textContent = 'Nuestras categorías van de U6 a U18. Escríbenos y te orientamos.';
      } else {
        ayuda.textContent = 'Con la edad te sugerimos una categoría y su horario.';
      }
    }
    enviar.href = CLUB.whatsapp ? urlWhatsApp(mensaje(datos)) : '#';
  };

  form.addEventListener('input', pintar);
  form.addEventListener('submit', (e) => e.preventDefault());
  // si algún día se borra CLUB.whatsapp, el botón avisa en vez de abrir un enlace roto
  enviar.addEventListener('click', (e) => {
    if (CLUB.whatsapp) return;
    e.preventDefault();
    estado.textContent = 'Escríbenos por Instagram: @clubrazaaqp.';
  });
  pintar();
}

/* ---------- Año del pie: "© 2026" pasa solo al año en curso ---------- */
function configurarAnio() {
  const anio = String(new Date().getFullYear());
  document.querySelectorAll('.pie__legal p').forEach((p) => {
    if (p.children.length === 0 && /©\s*\d{4}/.test(p.textContent)) {
      p.textContent = p.textContent.replace(/(©\s*)\d{4}/, `$1${anio}`);
    }
  });
}

configurarFotos();
configurarPresentacion();
configurarMenu();
configurarRevelado();
configurarPasadores();
configurarArmador();
configurarEdad();
configurarAnio();
